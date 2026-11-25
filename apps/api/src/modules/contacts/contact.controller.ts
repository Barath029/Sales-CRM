import { Request, Response } from 'express';
import { createContactSchema, updateContactSchema, mergeContactsSchema } from '@crm/shared';
import { Contact } from './contact.model.js';
import { Company } from '../companies/company.model.js';
import { Workspace } from '../workspaces/workspace.model.js';

function extractEmailDomain(email?: string): string | undefined {
  if (!email || !email.includes('@')) return undefined;
  return email.split('@')[1]?.toLowerCase().trim();
}

export async function listContacts(req: Request, res: Response): Promise<void> {
  try {
    const page = parseInt(req.query.page as string || '1', 10);
    const limit = parseInt(req.query.limit as string || '20', 10);
    const search = (req.query.search as string || '').trim();
    const stage = req.query.stage as string;
    const ownerId = req.query.ownerId as string;
    const companyId = req.query.companyId as string;

    const query: any = { workspaceId: req.workspaceId };

    // 1-character prefix search across firstName, lastName, email, phone
    if (search) {
      const searchRegex = new RegExp(`^${search}`, 'i');
      query.$or = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
      ];
    }

    if (stage) query.lifecycleStage = stage;
    if (ownerId) query.ownerId = ownerId;
    if (companyId) query.companyId = companyId;

    const skip = (page - 1) * limit;

    const [contacts, total] = await Promise.all([
      Contact.find(query)
        .populate('companyId', 'name domain')
        .populate('ownerId', 'name email photoUrl')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Contact.countDocuments(query),
    ]);

    const formatted = contacts.map(c => ({
      id: c._id,
      firstName: c.firstName,
      lastName: c.lastName,
      name: `${c.firstName} ${c.lastName}`.trim(),
      email: c.email,
      phone: c.phone,
      jobTitle: c.jobTitle,
      companyId: (c.companyId as any)?._id,
      companyName: (c.companyId as any)?.name,
      ownerId: (c.ownerId as any)?._id,
      ownerName: (c.ownerId as any)?.name || 'Unassigned',
      lifecycleStage: c.lifecycleStage,
      source: c.source,
      tags: c.tags,
      doNotContact: c.doNotContact,
      address: c.address,
      custom: c.custom,
      lastActivityAt: c.lastActivityAt,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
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

    const conditions: any[] = [];
    if (email) conditions.push({ email: (email as string).toLowerCase().trim() });
    if (phone) conditions.push({ phone: (phone as string).trim() });

    const existing = await Contact.findOne({
      workspaceId: req.workspaceId,
      $or: conditions,
    })
      .populate('companyId', 'name')
      .populate('ownerId', 'name');

    if (existing) {
      res.json({
        duplicate: true,
        contact: {
          id: existing._id,
          name: `${existing.firstName} ${existing.lastName}`.trim(),
          email: existing.email,
          phone: existing.phone,
          companyName: (existing.companyId as any)?.name,
          ownerName: (existing.ownerId as any)?.name,
          lifecycleStage: existing.lifecycleStage,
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

    // 1. Duplicate check (Email / Phone)
    const duplicateQuery: any[] = [];
    if (data.email) duplicateQuery.push({ email: data.email.toLowerCase().trim() });
    if (data.phone) duplicateQuery.push({ phone: data.phone.trim() });

    if (duplicateQuery.length > 0 && !force) {
      const existing = await Contact.findOne({
        workspaceId: req.workspaceId,
        $or: duplicateQuery,
      });

      if (existing) {
        res.status(409).json({
          error: 'A contact with this email or phone number already exists.',
          duplicateContactId: existing._id,
          existingContact: {
            id: existing._id,
            name: `${existing.firstName} ${existing.lastName}`.trim(),
            email: existing.email,
            phone: existing.phone,
          },
        });
        return;
      }
    }

    // 2. Domain Auto-linking: If no companyId supplied, search for company matching email domain
    let companyId = data.companyId;
    if (!companyId && data.email) {
      const domain = extractEmailDomain(data.email);
      // Skip generic email domains
      const genericDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com'];
      if (domain && !genericDomains.includes(domain)) {
        const matchedCompany = await Company.findOne({
          workspaceId: req.workspaceId,
          domain,
        });
        if (matchedCompany) {
          companyId = matchedCompany._id.toString();
        }
      }
    }

    const ownerId = data.ownerId || req.user!._id;

    const contact = await Contact.create({
      workspaceId: req.workspaceId,
      firstName: data.firstName,
      lastName: data.lastName || '',
      email: data.email?.toLowerCase().trim(),
      phone: data.phone?.trim(),
      jobTitle: data.jobTitle,
      companyId: companyId ? (companyId as any) : undefined,
      ownerId,
      lifecycleStage: data.lifecycleStage || 'Lead',
      source: data.source || 'Manual',
      tags: data.tags || [],
      doNotContact: data.doNotContact || false,
      address: data.address,
      custom: data.custom || {},
    });

    // Update workspace onboarding checklist: firstContactAdded
    await Workspace.findByIdAndUpdate(req.workspaceId, {
      'onboarding.firstContactAdded': true,
    });

    const populated = await Contact.findById(contact._id)
      .populate('companyId', 'name')
      .populate('ownerId', 'name email');

    res.status(201).json({
      message: 'Contact created successfully',
      contact: {
        id: contact._id,
        name: `${contact.firstName} ${contact.lastName}`.trim(),
        email: contact.email,
        phone: contact.phone,
        jobTitle: contact.jobTitle,
        companyId: (populated?.companyId as any)?._id,
        companyName: (populated?.companyId as any)?.name,
        ownerId,
        ownerName: (populated?.ownerId as any)?.name,
        lifecycleStage: contact.lifecycleStage,
        createdAt: contact.createdAt,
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
    const contact = await Contact.findOne({ _id: id, workspaceId: req.workspaceId })
      .populate('companyId', 'name domain industry phone')
      .populate('ownerId', 'name email photoUrl')
      .lean();

    if (!contact) {
      res.status(404).json({ error: 'Contact not found' });
      return;
    }

    res.json({
      contact: {
        id: contact._id,
        firstName: contact.firstName,
        lastName: contact.lastName,
        name: `${contact.firstName} ${contact.lastName}`.trim(),
        email: contact.email,
        phone: contact.phone,
        jobTitle: contact.jobTitle,
        companyId: (contact.companyId as any)?._id,
        company: contact.companyId,
        ownerId: (contact.ownerId as any)?._id,
        ownerName: (contact.ownerId as any)?.name,
        lifecycleStage: contact.lifecycleStage,
        source: contact.source,
        tags: contact.tags,
        doNotContact: contact.doNotContact,
        address: contact.address,
        custom: contact.custom,
        lastActivityAt: contact.lastActivityAt,
        createdAt: contact.createdAt,
        updatedAt: contact.updatedAt,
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

    const contact = await Contact.findOneAndUpdate(
      { _id: id, workspaceId: req.workspaceId },
      { $set: parseResult.data },
      { new: true }
    );

    if (!contact) {
      res.status(404).json({ error: 'Contact not found' });
      return;
    }

    res.json({ message: 'Contact updated successfully', contact });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update contact' });
  }
}

export async function deleteContact(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const result = await Contact.findOneAndDelete({ _id: id, workspaceId: req.workspaceId });
    if (!result) {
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

    const { primaryContactId, secondaryContactId, fieldSelections } = parseResult.data;

    const [primary, secondary] = await Promise.all([
      Contact.findOne({ _id: primaryContactId, workspaceId: req.workspaceId }),
      Contact.findOne({ _id: secondaryContactId, workspaceId: req.workspaceId }),
    ]);

    if (!primary || !secondary) {
      res.status(404).json({ error: 'One or both contacts not found for merging' });
      return;
    }

    // Merge strategy: keep primary, apply secondary values if chosen or if primary field was empty
    const mergedTags = Array.from(new Set([...primary.tags, ...secondary.tags]));

    primary.phone = primary.phone || secondary.phone;
    primary.jobTitle = primary.jobTitle || secondary.jobTitle;
    primary.companyId = primary.companyId || secondary.companyId;
    primary.tags = mergedTags;
    primary.custom = { ...secondary.custom, ...primary.custom };

    await primary.save();
    // Delete secondary after merge
    await Contact.findByIdAndDelete(secondaryContactId);

    res.json({ message: 'Contacts merged successfully', mergedContact: primary });
  } catch (err: any) {
    console.error('Merge error:', err);
    res.status(500).json({ error: 'Failed to merge contacts' });
  }
}
