import { Request, Response } from 'express';
import { query, withTransaction } from '../../core/db.js';

const VALID_LIFECYCLE_STAGES = ['Lead', 'Qualified', 'Customer', 'Lost / Inactive'] as const;

function normalizeLifecycleStage(val: any): (typeof VALID_LIFECYCLE_STAGES)[number] {
  if (!val) return 'Lead';
  const s = String(val).trim().toLowerCase();
  if (s === 'qualified') return 'Qualified';
  if (s === 'customer') return 'Customer';
  if (s === 'lost / inactive' || s === 'lost' || s === 'inactive') return 'Lost / Inactive';
  return 'Lead';
}

function normalizeRow(raw: Record<string, any>): Record<string, any> {
  const norm: Record<string, any> = { ...raw };
  const byKey: Record<string, any> = {};
  for (const [k, v] of Object.entries(raw)) {
    const cleanKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (cleanKey && v !== undefined && v !== null && String(v).trim() !== '') {
      byKey[cleanKey] = typeof v === 'string' ? v.trim() : v;
    }
  }

  const pick = (...keys: string[]) => {
    for (const k of keys) {
      if (byKey[k] !== undefined) return byKey[k];
    }
    return undefined;
  };

  norm.firstName = norm.firstName ?? pick('firstname', 'fname', 'givenname');
  norm.lastName = norm.lastName ?? pick('lastname', 'lname', 'surname', 'familyname');
  norm.name = norm.name ?? pick('name', 'fullname', 'contactname', 'dealname', 'companyname', 'title', 'opportunity');
  norm.email = norm.email ?? pick('email', 'emailaddress', 'mail', 'workemail');
  norm.phone = norm.phone ?? pick('phone', 'phonenumber', 'mobile', 'mobilenumber', 'telephone', 'tel', 'contactnumber');
  norm.jobTitle = norm.jobTitle ?? pick('jobtitle', 'title', 'role', 'designation', 'position');
  norm.companyName = norm.companyName ?? pick('companyname', 'company', 'organization', 'organisation', 'account', 'accountname');
  norm.lifecycleStage = norm.lifecycleStage ?? pick('lifecyclestage', 'stage', 'status');
  norm.source = norm.source ?? pick('source', 'leadsource');
  norm.domain = norm.domain ?? pick('domain', 'website', 'url');
  norm.industry = norm.industry ?? pick('industry', 'sector');
  norm.size = norm.size ?? pick('size', 'companysize', 'employees');
  norm.city = norm.city ?? pick('city', 'location');
  norm.country = norm.country ?? pick('country');
  norm.annualRevenue = norm.annualRevenue ?? pick('annualrevenue', 'revenue');
  norm.amount = norm.amount ?? pick('amount', 'value', 'dealvalue', 'price');
  norm.currency = norm.currency ?? pick('currency');
  norm.stageId = norm.stageId ?? pick('stageid', 'stage', 'pipelinestage');
  norm.expectedClose = norm.expectedClose ?? pick('expectedclose', 'closedate', 'expectedclosedate');

  return norm;
}

const GENERIC_DOMAINS = new Set(['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com']);

export async function bulkImport(req: Request, res: Response) {
  try {
    const workspaceId = req.workspaceId;
    const userId = req.user?.id;
    const { entityType, records, options = {} } = req.body;

    if (!workspaceId) {
      return res.status(400).json({ error: 'Workspace ID required' });
    }
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ error: 'Records must be a non-empty array' });
    }

    const duplicateStrategy = options.duplicateStrategy || 'skip';
    const autoLink = options.autoLink !== false;

    let successCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: Array<{ index: number; reason: string }> = [];

    await withTransaction(async (client) => {
      if (entityType === 'contacts') {
        const companyCache = new Map<string, string>();

        for (let i = 0; i < records.length; i++) {
          const item = normalizeRow(records[i]);

          if (!item.firstName && !item.name && !item.email && !item.phone) {
            errors.push({ index: i, reason: 'Requires at least Name, Email, or Phone' });
            continue;
          }

          const email = item.email ? String(item.email).trim().toLowerCase() : null;
          const phone = item.phone ? String(item.phone).trim() : null;

          let existingId: string | null = null;
          if (email) {
            const ex = await client.query(
              `SELECT id FROM contacts WHERE workspace_id = $1 AND lower(email) = $2 LIMIT 1`,
              [workspaceId, email]
            );
            existingId = ex.rows[0]?.id || null;
          } else if (phone) {
            const ex = await client.query(
              `SELECT id FROM contacts WHERE workspace_id = $1 AND phone = $2 LIMIT 1`,
              [workspaceId, phone]
            );
            existingId = ex.rows[0]?.id || null;
          }

          if (existingId) {
            if (duplicateStrategy === 'skip') {
              skippedCount++;
              continue;
            }
            if (duplicateStrategy === 'update') {
              await client.query(
                `UPDATE contacts
                 SET first_name = COALESCE($1, first_name),
                     last_name = COALESCE($2, last_name),
                     job_title = COALESCE($3, job_title),
                     phone = COALESCE($4, phone),
                     lifecycle_stage = COALESCE($5, lifecycle_stage),
                     updated_at = NOW()
                 WHERE id = $6`,
                [
                  item.firstName ? String(item.firstName).trim() : null,
                  item.lastName ? String(item.lastName).trim() : null,
                  item.jobTitle ? String(item.jobTitle).trim() : null,
                  phone,
                  item.lifecycleStage ? normalizeLifecycleStage(item.lifecycleStage) : null,
                  existingId,
                ]
              );
              updatedCount++;
              continue;
            }
          }

          let linkedCompanyId: string | null = item.companyId || null;
          if (!linkedCompanyId && (item.companyName || email)) {
            const domain = email && email.includes('@') ? email.split('@')[1] : null;
            const validDomain = domain && !GENERIC_DOMAINS.has(domain) ? domain : null;
            const compName = item.companyName ? String(item.companyName).trim() : null;
            const cacheKey = `${compName?.toLowerCase() || ''}|${validDomain || ''}`;

            if (companyCache.has(cacheKey)) {
              linkedCompanyId = companyCache.get(cacheKey)!;
            } else {
              const compMatch = await client.query(
                `SELECT id FROM companies
                 WHERE workspace_id = $1
                   AND (($2::text IS NOT NULL AND lower(name) = lower($2))
                     OR ($3::text IS NOT NULL AND lower(domain) = lower($3)))
                 LIMIT 1`,
                [workspaceId, compName, validDomain]
              );

              if (compMatch.rows[0]) {
                linkedCompanyId = compMatch.rows[0].id;
              } else if (compName && autoLink) {
                const newComp = await client.query(
                  `INSERT INTO companies (workspace_id, name, domain, owner_id)
                   VALUES ($1, $2, $3, $4)
                   RETURNING id`,
                  [workspaceId, compName, validDomain, userId]
                );
                linkedCompanyId = newComp.rows[0].id;
              }

              if (linkedCompanyId) {
                companyCache.set(cacheKey, linkedCompanyId);
              }
            }
          }

          const rawFirstName = item.firstName ? String(item.firstName).trim() : '';
          const rawName = item.name ? String(item.name).trim() : '';
          const firstName =
            rawFirstName ||
            (rawName ? rawName.split(/\s+/)[0] : '') ||
            (email ? email.split('@')[0] : '') ||
            'Contact';
          const lastName =
            (item.lastName ? String(item.lastName).trim() : '') ||
            (rawName ? rawName.split(/\s+/).slice(1).join(' ') : '');

          const tags = Array.isArray(item.tags) ? item.tags : item.tags ? [String(item.tags)] : ['Bulk Import'];

          await client.query(
            `INSERT INTO contacts (workspace_id, first_name, last_name, email, phone, job_title, company_id, owner_id, lifecycle_stage, source, tags)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [
              workspaceId,
              firstName,
              lastName,
              email,
              phone,
              item.jobTitle ? String(item.jobTitle).trim() : 'Executive',
              linkedCompanyId,
              item.ownerId || userId,
              normalizeLifecycleStage(item.lifecycleStage),
              item.source ? String(item.source).trim() : 'Import',
              tags,
            ]
          );
          successCount++;
        }
      } else if (entityType === 'companies') {
        for (let i = 0; i < records.length; i++) {
          const item = normalizeRow(records[i]);
          const companyName = item.companyName || item.name;
          if (!companyName) {
            errors.push({ index: i, reason: 'Company Name is required' });
            continue;
          }

          const cleanName = String(companyName).trim();
          const domain = item.domain
            ? String(item.domain).trim().toLowerCase().replace(/^https?:\/\//, '')
            : null;

          const ex = await client.query(
            `SELECT id FROM companies
             WHERE workspace_id = $1
               AND (lower(name) = lower($2) OR ($3::text IS NOT NULL AND lower(domain) = lower($3)))
             LIMIT 1`,
            [workspaceId, cleanName, domain]
          );

          if (ex.rows[0]) {
            if (duplicateStrategy === 'skip') {
              skippedCount++;
              continue;
            }
            if (duplicateStrategy === 'update') {
              await client.query(
                `UPDATE companies
                 SET industry = COALESCE($1, industry),
                     size = COALESCE($2, size),
                     phone = COALESCE($3, phone),
                     city = COALESCE($4, city),
                     annual_revenue = COALESCE($5, annual_revenue),
                     updated_at = NOW()
                 WHERE id = $6`,
                [
                  item.industry || null,
                  item.size || null,
                  item.phone || null,
                  item.city || null,
                  item.annualRevenue !== undefined
                    ? Number(String(item.annualRevenue).replace(/[^0-9.-]/g, '')) || 0
                    : null,
                  ex.rows[0].id,
                ]
              );
              updatedCount++;
              continue;
            }
          }

          const tags = Array.isArray(item.tags) ? item.tags : item.tags ? [String(item.tags)] : ['Bulk Import'];
          await client.query(
            `INSERT INTO companies (workspace_id, name, domain, industry, size, phone, city, country, annual_revenue, owner_id, tags)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [
              workspaceId,
              cleanName,
              domain,
              item.industry || 'Technology',
              item.size || '10-50',
              item.phone || null,
              item.city || 'Bangalore',
              item.country || 'India',
              Number(String(item.annualRevenue ?? 0).replace(/[^0-9.-]/g, '')) || 0,
              item.ownerId || userId,
              tags,
            ]
          );
          successCount++;
        }
      } else if (entityType === 'deals') {
        const stageProbabilities: Record<string, number> = {
          new: 10,
          contacted: 20,
          meeting: 40,
          proposal_sent: 60,
          negotiation: 80,
          won: 100,
          lost: 0,
        };

        for (let i = 0; i < records.length; i++) {
          const item = normalizeRow(records[i]);
          if (!item.name) {
            errors.push({ index: i, reason: 'Deal Name is required' });
            continue;
          }

          const stageId = item.stageId || 'new';
          let companyId: string | null = item.companyId || null;

          if (!companyId && item.companyName) {
            const compName = String(item.companyName).trim();
            const compRes = await client.query(
              `SELECT id FROM companies WHERE workspace_id = $1 AND lower(name) = lower($2) LIMIT 1`,
              [workspaceId, compName]
            );
            if (compRes.rows[0]) {
              companyId = compRes.rows[0].id;
            } else if (autoLink) {
              const created = await client.query(
                `INSERT INTO companies (workspace_id, name, owner_id) VALUES ($1, $2, $3) RETURNING id`,
                [workspaceId, compName, userId]
              );
              companyId = created.rows[0].id;
            }
          }

          const numericAmount = Math.max(0, Number(String(item.amount ?? 0).replace(/[^0-9.-]/g, '')) || 0);
          const probability =
            item.probability !== undefined ? Number(item.probability) : stageProbabilities[stageId] ?? 20;
          const expectedClose = item.expectedClose
            ? new Date(item.expectedClose)
            : new Date(Date.now() + 30 * 24 * 3600 * 1000);
          const tags = Array.isArray(item.tags) ? item.tags : item.tags ? [String(item.tags)] : ['Bulk Import'];

          await client.query(
            `INSERT INTO deals (workspace_id, name, amount, currency, stage_id, probability, company_id, contact_id, owner_id, expected_close, source, tags)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
            [
              workspaceId,
              String(item.name).trim(),
              numericAmount,
              item.currency || 'INR',
              stageId,
              probability,
              companyId,
              item.contactId || null,
              item.ownerId || userId,
              expectedClose,
              item.source || 'Bulk Import',
              tags,
            ]
          );
          successCount++;
        }
      } else {
        throw new Error('Unsupported entityType. Must be contacts, companies, or deals');
      }
    });

    res.json({
      success: true,
      entityType,
      totalProcessed: records.length,
      successCount,
      updatedCount,
      skippedCount,
      errorsCount: errors.length,
      errors: errors.slice(0, 20),
    });
  } catch (err: any) {
    console.error('Bulk import error:', err);
    res.status(500).json({ error: err.message || 'Bulk import failed' });
  }
}

export async function cleanWorkspace(req: Request, res: Response) {
  try {
    const workspaceId = req.workspaceId;
    if (!workspaceId) {
      return res.status(400).json({ error: 'Workspace ID required' });
    }

    const { target } = req.body;

    if (target === 'deals' || target === 'all' || !target) {
      await query(`DELETE FROM deals WHERE workspace_id = $1`, [workspaceId]);
    }
    if (target === 'contacts' || target === 'all' || !target) {
      await query(`DELETE FROM contacts WHERE workspace_id = $1`, [workspaceId]);
    }
    if (target === 'companies' || target === 'all' || !target) {
      await query(`DELETE FROM companies WHERE workspace_id = $1`, [workspaceId]);
    }
    if (target === 'activities' || target === 'all' || !target) {
      await query(`DELETE FROM activities WHERE workspace_id = $1`, [workspaceId]);
    }

    res.json({
      success: true,
      message: `Cleaned records for ${target || 'all entities'} successfully.`,
    });
  } catch (err: any) {
    console.error('Clean workspace error:', err);
    res.status(500).json({ error: 'Failed to clean workspace data' });
  }
}
