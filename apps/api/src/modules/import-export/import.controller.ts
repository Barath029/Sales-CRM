import { Request, Response } from 'express';
import { Contact } from '../contacts/contact.model.js';
import { Company } from '../companies/company.model.js';
import { Deal } from '../deals/deal.model.js';
import { Activity } from '../activities/activity.model.js';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Normalize an incoming CSV/Excel row so flexible header names
 * (e.g. "First Name", "first_name", "Email Address", "Company") map cleanly.
 */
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

/**
 * Bulk import records (Contacts, Companies, Deals)
 * Supports chunks of 100 to 10,000+ items with batching.
 */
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

    const duplicateStrategy = options.duplicateStrategy || 'skip'; // 'skip' | 'update'
    const autoLink = options.autoLink !== false;

    let successCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: Array<{ index: number; reason: string }> = [];

    const CHUNK_SIZE = 500;

    if (entityType === 'contacts') {
      // Process Contacts
      for (let i = 0; i < records.length; i += CHUNK_SIZE) {
        const chunk = records.slice(i, i + CHUNK_SIZE);
        const toInsert: any[] = [];

        for (let j = 0; j < chunk.length; j++) {
          const item = normalizeRow(chunk[j]);
          const globalIdx = i + j;

          if (!item.firstName && !item.name && !item.email && !item.phone) {
            errors.push({ index: globalIdx, reason: 'Requires at least Name, Email, or Phone' });
            continue;
          }

          const email = item.email ? String(item.email).trim().toLowerCase() : undefined;
          const phone = item.phone ? String(item.phone).trim() : undefined;

          // Check duplicate
          let existing = null;
          if (email || phone) {
            existing = await Contact.findOne({
              workspaceId,
              ...(email ? { email } : { phone }),
            });
          }

          if (existing) {
            if (duplicateStrategy === 'skip') {
              skippedCount++;
              continue;
            } else if (duplicateStrategy === 'update') {
              existing.firstName = item.firstName || existing.firstName;
              existing.lastName = item.lastName || existing.lastName;
              existing.jobTitle = item.jobTitle || existing.jobTitle;
              existing.phone = item.phone || existing.phone;
              existing.lifecycleStage = item.lifecycleStage || existing.lifecycleStage;
              await existing.save();
              updatedCount++;
              continue;
            }
          }

          // Auto-link Company by Domain or Company Name
          let linkedCompanyId = item.companyId;
          if (!linkedCompanyId && (item.companyName || email)) {
            const domain = email && email.includes('@') ? email.split('@')[1] : null;
            const companyMatch = await Company.findOne({
              workspaceId,
              $or: [
                ...(item.companyName ? [{ name: new RegExp(`^${escapeRegex(String(item.companyName))}$`, 'i') }] : []),
                ...(domain && !['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'].includes(domain)
                  ? [{ domain }]
                  : []),
              ],
            });

            if (companyMatch) {
              linkedCompanyId = companyMatch._id;
            } else if (item.companyName && autoLink) {
              // Create Company on the fly
              const newComp = await Company.create({
                workspaceId,
                name: String(item.companyName).trim(),
                domain: domain && !['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'].includes(domain) ? domain : undefined,
                ownerId: userId,
              });
              linkedCompanyId = newComp._id;
            }
          }

          const firstName = item.firstName || (item.name ? String(item.name).split(' ')[0] : 'Lead');
          const lastName = item.lastName || (item.name && String(item.name).split(' ').slice(1).join(' ')) || '';

          toInsert.push({
            workspaceId,
            firstName,
            lastName,
            email,
            phone,
            jobTitle: item.jobTitle || 'Executive',
            companyId: linkedCompanyId,
            ownerId: item.ownerId || userId,
            lifecycleStage: item.lifecycleStage || 'Lead',
            source: item.source || 'Import',
            tags: Array.isArray(item.tags) ? item.tags : item.tags ? [item.tags] : ['Bulk Import'],
            createdAt: new Date(),
          });
        }

        if (toInsert.length > 0) {
          const inserted = await Contact.insertMany(toInsert, { ordered: false });
          successCount += inserted.length;
        }
      }
    } else if (entityType === 'companies') {
      // Process Companies
      for (let i = 0; i < records.length; i += CHUNK_SIZE) {
        const chunk = records.slice(i, i + CHUNK_SIZE);
        const toInsert: any[] = [];

        for (let j = 0; j < chunk.length; j++) {
          const item = normalizeRow(chunk[j]);
          const globalIdx = i + j;

          const companyName = item.companyName || item.name;
          if (!companyName) {
            errors.push({ index: globalIdx, reason: 'Company Name is required' });
            continue;
          }

          const domain = item.domain ? String(item.domain).trim().toLowerCase().replace(/^https?:\/\//, '') : undefined;
          let existing = await Company.findOne({
            workspaceId,
            $or: [
              { name: new RegExp(`^${escapeRegex(String(companyName).trim())}$`, 'i') },
              ...(domain ? [{ domain }] : []),
            ],
          });

          if (existing) {
            if (duplicateStrategy === 'skip') {
              skippedCount++;
              continue;
            } else if (duplicateStrategy === 'update') {
              existing.industry = item.industry || existing.industry;
              existing.size = item.size || existing.size;
              existing.phone = item.phone || existing.phone;
              existing.city = item.city || existing.city;
              existing.annualRevenue = item.annualRevenue || existing.annualRevenue;
              await existing.save();
              updatedCount++;
              continue;
            }
          }

          toInsert.push({
            workspaceId,
            name: String(companyName).trim(),
            domain,
            industry: item.industry || 'Technology',
            size: item.size || '10-50',
            phone: item.phone,
            city: item.city || 'Bangalore',
            country: item.country || 'India',
            annualRevenue: Number(String(item.annualRevenue ?? 0).replace(/[^0-9.-]/g, '')) || 0,
            ownerId: item.ownerId || userId,
            tags: Array.isArray(item.tags) ? item.tags : item.tags ? [item.tags] : ['Bulk Import'],
            createdAt: new Date(),
          });
        }

        if (toInsert.length > 0) {
          const inserted = await Company.insertMany(toInsert, { ordered: false });
          successCount += inserted.length;
        }
      }
    } else if (entityType === 'deals') {
      // Process Deals
      for (let i = 0; i < records.length; i += CHUNK_SIZE) {
        const chunk = records.slice(i, i + CHUNK_SIZE);
        const toInsert: any[] = [];

        for (let j = 0; j < chunk.length; j++) {
          const item = normalizeRow(chunk[j]);
          const globalIdx = i + j;

          if (!item.name) {
            errors.push({ index: globalIdx, reason: 'Deal Name is required' });
            continue;
          }

          const stageId = item.stageId || 'new';
          const stageProbabilities: Record<string, number> = {
            new: 10,
            contacted: 20,
            meeting: 40,
            proposal_sent: 60,
            negotiation: 80,
            won: 100,
            lost: 0,
          };

          // Find or create company if company name provided
          let companyId = item.companyId;
          if (!companyId && item.companyName) {
            let comp = await Company.findOne({ workspaceId, name: new RegExp(`^${escapeRegex(String(item.companyName).trim())}$`, 'i') });
            if (!comp && autoLink) {
              comp = await Company.create({
                workspaceId,
                name: String(item.companyName).trim(),
                ownerId: userId,
              });
            }
            if (comp) companyId = comp._id;
          }

          const numericAmount = Number(String(item.amount ?? 0).replace(/[^0-9.-]/g, '')) || 0;

          toInsert.push({
            workspaceId,
            name: String(item.name).trim(),
            amount: numericAmount,
            currency: item.currency || 'INR',
            stageId,
            probability: item.probability !== undefined ? Number(item.probability) : (stageProbabilities[stageId] || 20),
            companyId,
            contactId: item.contactId,
            ownerId: item.ownerId || userId,
            expectedClose: item.expectedClose ? new Date(item.expectedClose) : new Date(Date.now() + 30 * 24 * 3600 * 1000),
            source: item.source || 'Bulk Import',
            tags: Array.isArray(item.tags) ? item.tags : item.tags ? [item.tags] : ['Bulk Import'],
            createdAt: new Date(),
          });
        }

        if (toInsert.length > 0) {
          const inserted = await Deal.insertMany(toInsert, { ordered: false });
          successCount += inserted.length;
        }
      }
    } else {
      return res.status(400).json({ error: 'Unsupported entityType. Must be contacts, companies, or deals' });
    }

    res.json({
      success: true,
      entityType,
      totalProcessed: records.length,
      successCount,
      updatedCount,
      skippedCount,
      errorsCount: errors.length,
      errors: errors.slice(0, 20), // return top 20 errors if any
    });
  } catch (err: any) {
    console.error('Bulk import error:', err);
    res.status(500).json({ error: err.message || 'Bulk import failed' });
  }
}

/**
 * Wipe all workspace records (Deals, Contacts, Companies, Activities)
 * To give a completely clean, fresh canvas.
 */
export async function cleanWorkspace(req: Request, res: Response) {
  try {
    const workspaceId = req.workspaceId;
    if (!workspaceId) {
      return res.status(400).json({ error: 'Workspace ID required' });
    }

    const { target } = req.body; // 'all' | 'deals' | 'contacts' | 'companies'

    if (target === 'deals' || target === 'all' || !target) {
      await Deal.deleteMany({ workspaceId });
    }
    if (target === 'contacts' || target === 'all' || !target) {
      await Contact.deleteMany({ workspaceId });
    }
    if (target === 'companies' || target === 'all' || !target) {
      await Company.deleteMany({ workspaceId });
    }
    if (target === 'activities' || target === 'all' || !target) {
      await Activity.deleteMany({ workspaceId });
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
