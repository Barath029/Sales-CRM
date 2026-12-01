import { Request, Response } from 'express';
import { createCompanySchema, updateCompanySchema } from '@crm/shared';
import { query } from '../../core/db.js';

function extractDomain(urlOrEmail?: string): string | undefined {
  if (!urlOrEmail) return undefined;
  try {
    let clean = urlOrEmail.trim().toLowerCase();
    if (clean.includes('@')) {
      clean = clean.split('@')[1];
    }
    clean = clean.replace(/^(?:https?:\/\/)?(?:www\.)?/i, '').split('/')[0];
    return clean || undefined;
  } catch {
    return undefined;
  }
}

export async function listCompanies(req: Request, res: Response): Promise<void> {
  try {
    const page = parseInt((req.query.page as string) || '1', 10);
    const limit = parseInt((req.query.limit as string) || '20', 10);
    const search = ((req.query.search as string) || '').trim();
    const ownerId = req.query.ownerId as string;
    const industry = req.query.industry as string;

    const conditions: string[] = ['c.workspace_id = $1'];
    const params: any[] = [req.workspaceId];

    if (search) {
      params.push(`${search}%`);
      const idx = params.length;
      conditions.push(`(c.name ILIKE $${idx} OR c.domain ILIKE $${idx})`);
    }
    if (ownerId) {
      params.push(ownerId);
      conditions.push(`c.owner_id = $${params.length}`);
    }
    if (industry) {
      params.push(industry);
      conditions.push(`c.industry = $${params.length}`);
    }

    const where = conditions.join(' AND ');
    const offset = (page - 1) * limit;

    const countRes = await query(`SELECT COUNT(*)::int AS total FROM companies c WHERE ${where}`, params);
    const total = countRes.rows[0]?.total || 0;

    params.push(limit, offset);
    const rowsRes = await query(
      `SELECT c.*, u.name AS owner_name,
              (SELECT COUNT(*)::int FROM contacts ct WHERE ct.company_id = c.id) AS contact_count
       FROM companies c
       LEFT JOIN users u ON u.id = c.owner_id
       WHERE ${where}
       ORDER BY c.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    const formatted = rowsRes.rows.map((c) => ({
      id: c.id,
      name: c.name,
      domain: c.domain,
      industry: c.industry,
      size: c.size,
      phone: c.phone,
      annualRevenue: c.annual_revenue !== null ? Number(c.annual_revenue) : 0,
      city: c.city,
      country: c.country,
      tags: c.tags || [],
      custom: c.custom || {},
      ownerId: c.owner_id,
      ownerName: c.owner_name || 'Unassigned',
      contactCount: c.contact_count || 0,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    }));

    res.json({
      companies: formatted,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err: any) {
    console.error('List companies error:', err);
    res.status(500).json({ error: 'Failed to retrieve companies' });
  }
}

export async function createCompany(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = createCompanySchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.errors[0].message });
      return;
    }

    const data = parseResult.data;
    const domain = extractDomain(data.domain || data.name);
    const ownerId = data.ownerId || req.user!.id;

    if (domain) {
      const existing = await query(
        `SELECT id, name FROM companies
         WHERE workspace_id = $1 AND (lower(domain) = lower($2) OR lower(name) = lower($3))
         LIMIT 1`,
        [req.workspaceId, domain, data.name]
      );
      if (existing.rowCount && existing.rowCount > 0) {
        const ex = existing.rows[0];
        res.status(409).json({
          error: `Company with domain '${domain}' or name '${data.name}' already exists.`,
          existingCompany: { id: ex.id, name: ex.name },
        });
        return;
      }
    }

    const inserted = await query(
      `INSERT INTO companies (workspace_id, name, domain, industry, size, phone, owner_id, annual_revenue, city, country, tags, custom)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb)
       RETURNING *`,
      [
        req.workspaceId,
        data.name,
        domain || null,
        data.industry || null,
        data.size || null,
        data.phone || null,
        ownerId,
        data.annualRevenue ?? 0,
        data.city || null,
        data.country || null,
        data.tags || [],
        JSON.stringify(data.custom || {}),
      ]
    );
    const company = inserted.rows[0];

    if (domain) {
      await query(
        `UPDATE contacts
         SET company_id = $1, updated_at = NOW()
         WHERE workspace_id = $2 AND company_id IS NULL AND lower(email) LIKE $3`,
        [company.id, req.workspaceId, `%@${domain}`]
      );
    }

    const ownerRes = await query(`SELECT name FROM users WHERE id = $1`, [ownerId]);

    res.status(201).json({
      message: 'Company created successfully',
      company: {
        id: company.id,
        name: company.name,
        domain: company.domain,
        industry: company.industry,
        ownerId,
        ownerName: ownerRes.rows[0]?.name,
        createdAt: company.created_at,
      },
    });
  } catch (err: any) {
    console.error('Create company error:', err);
    res.status(500).json({ error: 'Failed to create company' });
  }
}

export async function getCompanyById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const compRes = await query(
      `SELECT c.*, u.name AS owner_name
       FROM companies c
       LEFT JOIN users u ON u.id = c.owner_id
       WHERE c.id = $1 AND c.workspace_id = $2`,
      [id, req.workspaceId]
    );
    const company = compRes.rows[0];
    if (!company) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }

    const contactsRes = await query(
      `SELECT ct.*, u.name AS owner_name
       FROM contacts ct
       LEFT JOIN users u ON u.id = ct.owner_id
       WHERE ct.company_id = $1 AND ct.workspace_id = $2
       ORDER BY ct.created_at DESC`,
      [id, req.workspaceId]
    );

    res.json({
      company: {
        id: company.id,
        name: company.name,
        domain: company.domain,
        industry: company.industry,
        size: company.size,
        phone: company.phone,
        annualRevenue: company.annual_revenue !== null ? Number(company.annual_revenue) : 0,
        city: company.city,
        country: company.country,
        tags: company.tags || [],
        custom: company.custom || {},
        ownerId: company.owner_id,
        ownerName: company.owner_name,
        createdAt: company.created_at,
        updatedAt: company.updated_at,
      },
      contacts: contactsRes.rows.map((c) => ({
        id: c.id,
        name: `${c.first_name} ${c.last_name}`.trim(),
        email: c.email,
        phone: c.phone,
        jobTitle: c.job_title,
        lifecycleStage: c.lifecycle_stage,
        ownerName: c.owner_name,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve company' });
  }
}

export async function updateCompany(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const parseResult = updateCompanySchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.errors[0].message });
      return;
    }

    const data = parseResult.data;
    const domain = data.domain ? extractDomain(data.domain) : undefined;

    const updated = await query(
      `UPDATE companies
       SET name = COALESCE($1, name),
           domain = COALESCE($2, domain),
           industry = COALESCE($3, industry),
           size = COALESCE($4, size),
           phone = COALESCE($5, phone),
           annual_revenue = COALESCE($6, annual_revenue),
           city = COALESCE($7, city),
           country = COALESCE($8, country),
           tags = COALESCE($9, tags),
           custom = COALESCE($10::jsonb, custom),
           updated_at = NOW()
       WHERE id = $11 AND workspace_id = $12
       RETURNING *`,
      [
        data.name || null,
        domain || null,
        data.industry || null,
        data.size || null,
        data.phone || null,
        data.annualRevenue ?? null,
        data.city || null,
        data.country || null,
        data.tags || null,
        data.custom ? JSON.stringify(data.custom) : null,
        id,
        req.workspaceId,
      ]
    );

    if (!updated.rowCount || updated.rowCount === 0) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }

    res.json({ message: 'Company updated successfully', company: updated.rows[0] });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update company' });
  }
}

export async function bulkReassign(req: Request, res: Response): Promise<void> {
  try {
    const { companyIds, newOwnerId } = req.body;
    if (!Array.isArray(companyIds) || !newOwnerId) {
      res.status(400).json({ error: 'companyIds array and newOwnerId are required' });
      return;
    }

    const userRes = await query(
      `SELECT u.id, u.name
       FROM users u
       JOIN user_memberships um ON um.user_id = u.id
       WHERE u.id = $1 AND um.workspace_id = $2`,
      [newOwnerId, req.workspaceId]
    );
    const user = userRes.rows[0];
    if (!user) {
      res.status(404).json({ error: 'Selected owner not found in workspace' });
      return;
    }

    await query(
      `UPDATE companies
       SET owner_id = $1, updated_at = NOW()
       WHERE id = ANY($2::uuid[]) AND workspace_id = $3`,
      [newOwnerId, companyIds, req.workspaceId]
    );

    res.json({ message: `Successfully reassigned ${companyIds.length} companies to ${user.name}` });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to reassign companies' });
  }
}
