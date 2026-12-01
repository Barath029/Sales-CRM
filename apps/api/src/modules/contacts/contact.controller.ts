import { Request, Response } from 'express';
import { createContactSchema, updateContactSchema, mergeContactsSchema } from '@crm/shared';
import { query } from '../../core/db.js';

function extractEmailDomain(email?: string): string | undefined {
  if (!email || !email.includes('@')) return undefined;
  return email.split('@')[1]?.toLowerCase().trim();
}

export async function listContacts(req: Request, res: Response): Promise<void> {
  try {
    const page = parseInt((req.query.page as string) || '1', 10);
    const limit = parseInt((req.query.limit as string) || '20', 10);
    const search = ((req.query.search as string) || '').trim();
    const stage = req.query.stage as string;
    const ownerId = req.query.ownerId as string;
    const companyId = req.query.companyId as string;

    const conditions: string[] = ['ct.workspace_id = $1'];
    const params: any[] = [req.workspaceId];

    if (search) {
      params.push(`${search}%`);
      const idx = params.length;
      conditions.push(`(ct.first_name ILIKE $${idx} OR ct.last_name ILIKE $${idx} OR ct.email ILIKE $${idx} OR ct.phone ILIKE $${idx})`);
    }
    if (stage) {
      params.push(stage);
      conditions.push(`ct.lifecycle_stage = $${params.length}`);
    }
    if (ownerId) {
      params.push(ownerId);
      conditions.push(`ct.owner_id = $${params.length}`);
    }
    if (companyId) {
      params.push(companyId);
      conditions.push(`ct.company_id = $${params.length}`);
    }

    const where = conditions.join(' AND ');
    const offset = (page - 1) * limit;

    const countRes = await query(`SELECT COUNT(*)::int AS total FROM contacts ct WHERE ${where}`, params);
    const total = countRes.rows[0]?.total || 0;

    params.push(limit, offset);
    const rowsRes = await query(
      `SELECT ct.*, co.name AS company_name, co.domain AS company_domain, u.name AS owner_name
       FROM contacts ct
       LEFT JOIN companies co ON co.id = ct.company_id
       LEFT JOIN users u ON u.id = ct.owner_id
       WHERE ${where}
       ORDER BY ct.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    const formatted = rowsRes.rows.map((c) => ({
      id: c.id,
      firstName: c.first_name,
      lastName: c.last_name,
      name: `${c.first_name} ${c.last_name}`.trim(),
      email: c.email,
      phone: c.phone,
      jobTitle: c.job_title,
      companyId: c.company_id,
      companyName: c.company_name,
      ownerId: c.owner_id,
      ownerName: c.owner_name || 'Unassigned',
      lifecycleStage: c.lifecycle_stage,
      source: c.source,
      tags: c.tags || [],
      doNotContact: c.do_not_contact,
      address: c.address,
      custom: c.custom || {},
      lastActivityAt: c.last_activity_at,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    }));

    res.json({
      contacts: formatted,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err: any) {
    console.error('List contacts error:', err);
    res.status(500).json({ error: 'Failed to retrieve contacts' });
  }
}

export async function checkDuplicate(req: Request, res: Response): Promise<void> {
  try {
    const { email, phone } = req.query;
    if (!email && !phone) {
      res.json({ duplicate: false });
      return;
    }

    const conditions: string[] = [];
    const params: any[] = [req.workspaceId];
    if (email) {
      params.push((email as string).toLowerCase().trim());
      conditions.push(`lower(ct.email) = $${params.length}`);
    }
    if (phone) {
      params.push((phone as string).trim());
      conditions.push(`ct.phone = $${params.length}`);
    }

    const resRow = await query(
      `SELECT ct.*, co.name AS company_name, u.name AS owner_name
       FROM contacts ct
       LEFT JOIN companies co ON co.id = ct.company_id
       LEFT JOIN users u ON u.id = ct.owner_id
       WHERE ct.workspace_id = $1 AND (${conditions.join(' OR ')})
       LIMIT 1`,
      params
    );
    const existing = resRow.rows[0];

    if (existing) {
      res.json({
        duplicate: true,
        contact: {
          id: existing.id,
          name: `${existing.first_name} ${existing.last_name}`.trim(),
          email: existing.email,
          phone: existing.phone,
          companyName: existing.company_name,
          ownerName: existing.owner_name,
          lifecycleStage: existing.lifecycle_stage,
        },
      });
      return;
    }

    res.json({ duplicate: false });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to verify duplicate status' });
  }
}

export async function createContact(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = createContactSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.errors[0].message });
      return;
    }

    const data = parseResult.data;
    const force = req.query.force === 'true';

    if ((data.email || data.phone) && !force) {
      const dupConds: string[] = [];
      const dupParams: any[] = [req.workspaceId];
      if (data.email) {
        dupParams.push(data.email.toLowerCase().trim());
        dupConds.push(`lower(email) = $${dupParams.length}`);
      }
      if (data.phone) {
        dupParams.push(data.phone.trim());
        dupConds.push(`phone = $${dupParams.length}`);
      }

      const existingRes = await query(
        `SELECT id, first_name, last_name, email, phone
         FROM contacts WHERE workspace_id = $1 AND (${dupConds.join(' OR ')}) LIMIT 1`,
        dupParams
      );
      const existing = existingRes.rows[0];
      if (existing) {
        res.status(409).json({
          error: 'A contact with this email or phone number already exists.',
          duplicateContactId: existing.id,
          existingContact: {
            id: existing.id,
            name: `${existing.first_name} ${existing.last_name}`.trim(),
            email: existing.email,
            phone: existing.phone,
          },
        });
        return;
      }
    }

    let companyId = data.companyId;
    if (!companyId && data.email) {
      const domain = extractEmailDomain(data.email);
      const genericDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com'];
      if (domain && !genericDomains.includes(domain)) {
        const matched = await query(
          `SELECT id FROM companies WHERE workspace_id = $1 AND lower(domain) = $2 LIMIT 1`,
          [req.workspaceId, domain]
        );
        if (matched.rows[0]) {
          companyId = matched.rows[0].id;
        }
      }
    }

    const ownerId = data.ownerId || req.user!.id;

    const inserted = await query(
      `INSERT INTO contacts (workspace_id, first_name, last_name, email, phone, job_title, company_id, owner_id, lifecycle_stage, source, tags, do_not_contact, address, custom)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, $14::jsonb)
       RETURNING *`,
      [
        req.workspaceId,
        data.firstName,
        data.lastName || '',
        data.email ? data.email.toLowerCase().trim() : null,
        data.phone ? data.phone.trim() : null,
        data.jobTitle || null,
        companyId || null,
        ownerId,
        data.lifecycleStage || 'Lead',
        data.source || 'Manual',
        data.tags || [],
        data.doNotContact || false,
        data.address ? JSON.stringify(data.address) : null,
        JSON.stringify(data.custom || {}),
      ]
    );
    const contact = inserted.rows[0];

    await query(
      `UPDATE workspaces
       SET onboarding = jsonb_set(onboarding, '{firstContactAdded}', 'true'::jsonb), updated_at = NOW()
       WHERE id = $1`,
      [req.workspaceId]
    );

    const popRes = await query(
      `SELECT co.name AS company_name, u.name AS owner_name
       FROM contacts ct
       LEFT JOIN companies co ON co.id = ct.company_id
       LEFT JOIN users u ON u.id = ct.owner_id
       WHERE ct.id = $1`,
      [contact.id]
    );

    res.status(201).json({
      message: 'Contact created successfully',
      contact: {
        id: contact.id,
        name: `${contact.first_name} ${contact.last_name}`.trim(),
        email: contact.email,
        phone: contact.phone,
        jobTitle: contact.job_title,
        companyId: contact.company_id,
        companyName: popRes.rows[0]?.company_name,
        ownerId,
        ownerName: popRes.rows[0]?.owner_name,
        lifecycleStage: contact.lifecycle_stage,
        createdAt: contact.created_at,
      },
    });
  } catch (err: any) {
    console.error('Create contact error:', err);
    res.status(500).json({ error: 'Failed to create contact' });
  }
}

export async function getContactById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const resRow = await query(
      `SELECT ct.*,
              co.id AS co_id, co.name AS co_name, co.domain AS co_domain, co.industry AS co_industry, co.phone AS co_phone,
              u.name AS owner_name
       FROM contacts ct
       LEFT JOIN companies co ON co.id = ct.company_id
       LEFT JOIN users u ON u.id = ct.owner_id
       WHERE ct.id = $1 AND ct.workspace_id = $2`,
      [id, req.workspaceId]
    );
    const contact = resRow.rows[0];
    if (!contact) {
      res.status(404).json({ error: 'Contact not found' });
      return;
    }

    res.json({
      contact: {
        id: contact.id,
        firstName: contact.first_name,
        lastName: contact.last_name,
        name: `${contact.first_name} ${contact.last_name}`.trim(),
        email: contact.email,
        phone: contact.phone,
        jobTitle: contact.job_title,
        companyId: contact.company_id,
        company: contact.co_id
          ? {
              id: contact.co_id,
              name: contact.co_name,
              domain: contact.co_domain,
              industry: contact.co_industry,
              phone: contact.co_phone,
            }
          : null,
        ownerId: contact.owner_id,
        ownerName: contact.owner_name,
        lifecycleStage: contact.lifecycle_stage,
        source: contact.source,
        tags: contact.tags || [],
        doNotContact: contact.do_not_contact,
        address: contact.address,
        custom: contact.custom || {},
        lastActivityAt: contact.last_activity_at,
        createdAt: contact.created_at,
        updatedAt: contact.updated_at,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve contact' });
  }
}

export async function updateContact(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const parseResult = updateContactSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.errors[0].message });
      return;
    }

    const d = parseResult.data;
    const updated = await query(
      `UPDATE contacts
       SET first_name = COALESCE($1, first_name),
           last_name = COALESCE($2, last_name),
           email = COALESCE($3, email),
           phone = COALESCE($4, phone),
           job_title = COALESCE($5, job_title),
           company_id = COALESCE($6, company_id),
           lifecycle_stage = COALESCE($7, lifecycle_stage),
           source = COALESCE($8, source),
           tags = COALESCE($9, tags),
           do_not_contact = COALESCE($10, do_not_contact),
           address = COALESCE($11::jsonb, address),
           custom = COALESCE($12::jsonb, custom),
           updated_at = NOW()
       WHERE id = $13 AND workspace_id = $14
       RETURNING *`,
      [
        d.firstName || null,
        d.lastName ?? null,
        d.email ? d.email.toLowerCase().trim() : null,
        d.phone ?? null,
        d.jobTitle ?? null,
        d.companyId || null,
        d.lifecycleStage || null,
        d.source || null,
        d.tags || null,
        d.doNotContact ?? null,
        d.address ? JSON.stringify(d.address) : null,
        d.custom ? JSON.stringify(d.custom) : null,
        id,
        req.workspaceId,
      ]
    );

    if (!updated.rowCount || updated.rowCount === 0) {
      res.status(404).json({ error: 'Contact not found' });
      return;
    }

    res.json({ message: 'Contact updated successfully', contact: updated.rows[0] });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update contact' });
  }
}

export async function deleteContact(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const deleted = await query(`DELETE FROM contacts WHERE id = $1 AND workspace_id = $2 RETURNING id`, [
      id,
      req.workspaceId,
    ]);
    if (!deleted.rowCount || deleted.rowCount === 0) {
      res.status(404).json({ error: 'Contact not found' });
      return;
    }
    res.json({ message: 'Contact deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete contact' });
  }
}

export async function mergeContacts(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = mergeContactsSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.errors[0].message });
      return;
    }

    const { primaryContactId, secondaryContactId } = parseResult.data;

    const [pRes, sRes] = await Promise.all([
      query(`SELECT * FROM contacts WHERE id = $1 AND workspace_id = $2`, [primaryContactId, req.workspaceId]),
      query(`SELECT * FROM contacts WHERE id = $1 AND workspace_id = $2`, [secondaryContactId, req.workspaceId]),
    ]);
    const primary = pRes.rows[0];
    const secondary = sRes.rows[0];

    if (!primary || !secondary) {
      res.status(404).json({ error: 'One or both contacts not found for merging' });
      return;
    }

    const mergedTags = Array.from(new Set([...(primary.tags || []), ...(secondary.tags || [])]));
    const mergedCustom = { ...(secondary.custom || {}), ...(primary.custom || {}) };

    const updated = await query(
      `UPDATE contacts
       SET phone = COALESCE(phone, $1),
           job_title = COALESCE(job_title, $2),
           company_id = COALESCE(company_id, $3),
           tags = $4,
           custom = $5::jsonb,
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [
        secondary.phone || null,
        secondary.job_title || null,
        secondary.company_id || null,
        mergedTags,
        JSON.stringify(mergedCustom),
        primaryContactId,
      ]
    );

    await query(`DELETE FROM contacts WHERE id = $1 AND workspace_id = $2`, [secondaryContactId, req.workspaceId]);

    res.json({ message: 'Contacts merged successfully', mergedContact: updated.rows[0] });
  } catch (err: any) {
    console.error('Merge error:', err);
    res.status(500).json({ error: 'Failed to merge contacts' });
  }
}
