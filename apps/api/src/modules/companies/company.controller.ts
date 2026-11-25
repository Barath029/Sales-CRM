import { Request, Response } from 'express';
import { createCompanySchema, updateCompanySchema } from '@crm/shared';
import { Company } from './company.model.js';
import { Contact } from '../contacts/contact.model.js';
import { User } from '../../modules/auth/user.model.js';

function extractDomain(urlOrEmail?: string): string | undefined {
  if (!urlOrEmail) return undefined;
  try {
    let clean = urlOrEmail.trim().toLowerCase();
    if (clean.includes('@')) {
      clean = clean.split('@')[1];
    }
    clean = clean.replace(/^(?:https?:\/\/)?(?:www\.)?/i, '').split('/')[0];
    return clean;
  } catch {
    return undefined;
  }
}

export async function listCompanies(req: Request, res: Response): Promise<void> {
  try {
    const page = parseInt(req.query.page as string || '1', 10);
    const limit = parseInt(req.query.limit as string || '20', 10);
    const search = (req.query.search as string || '').trim();
    const ownerId = req.query.ownerId as string;
    const industry = req.query.industry as string;

    const query: any = { workspaceId: req.workspaceId };

    // 1-character prefix search across name and domain
    if (search) {
      const searchRegex = new RegExp(`^${search}`, 'i');
      query.$or = [
        { name: searchRegex },
        { domain: searchRegex },
      ];
    }

    if (ownerId) query.ownerId = ownerId;
    if (industry) query.industry = industry;

    const skip = (page - 1) * limit;

    const [companies, total] = await Promise.all([
      Company.find(query)
        .populate('ownerId', 'name email photoUrl')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Company.countDocuments(query),
    ]);

    // Attach contact count for each company
    const companyIds = companies.map(c => c._id);
    const contactCounts = await Contact.aggregate([
      { $match: { companyId: { $in: companyIds } } },
      { $group: { _id: '$companyId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(contactCounts.map(item => [item._id.toString(), item.count]));

    const formatted = companies.map(c => ({
      id: c._id,
      name: c.name,
      domain: c.domain,
      industry: c.industry,
      size: c.size,
      phone: c.phone,
      annualRevenue: c.annualRevenue,
      city: c.city,
      country: c.country,
      tags: c.tags,
      custom: c.custom,
      ownerId: (c.ownerId as any)?._id,
      ownerName: (c.ownerId as any)?.name || 'Unassigned',
      contactCount: countMap.get(c._id.toString()) || 0,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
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

    // Mandatory owner: default to logged-in user if not supplied
    const ownerId = data.ownerId || req.user!._id;

    // Check if company with same name or domain exists in workspace
    if (domain) {
      const existing = await Company.findOne({
        workspaceId: req.workspaceId,
        $or: [{ domain }, { name: data.name }],
      });
      if (existing) {
        res.status(409).json({
          error: `Company with domain '${domain}' or name '${data.name}' already exists.`,
          existingCompany: { id: existing._id, name: existing.name },
        });
        return;
      }
    }

    const company = await Company.create({
      workspaceId: req.workspaceId,
      name: data.name,
      domain,
      industry: data.industry,
      size: data.size,
      phone: data.phone,
      ownerId,
      annualRevenue: data.annualRevenue,
      city: data.city,
      country: data.country,
      tags: data.tags,
      custom: data.custom || {},
    });

    // Auto-link any existing orphaned contacts with matching email domain
    if (domain) {
      const domainRegex = new RegExp(`@${domain}$`, 'i');
      await Contact.updateMany(
        { workspaceId: req.workspaceId, email: domainRegex, companyId: { $exists: false } },
        { $set: { companyId: company._id } }
      );
    }

    const populated = await Company.findById(company._id).populate('ownerId', 'name email');

    res.status(201).json({
      message: 'Company created successfully',
      company: {
        id: company._id,
        name: company.name,
        domain: company.domain,
        industry: company.industry,
        ownerId,
        ownerName: (populated?.ownerId as any)?.name,
        createdAt: company.createdAt,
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
    const company = await Company.findOne({ _id: id, workspaceId: req.workspaceId })
      .populate('ownerId', 'name email photoUrl')
      .lean();

    if (!company) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }

    // Fetch linked contacts
    const contacts = await Contact.find({ companyId: id, workspaceId: req.workspaceId })
      .populate('ownerId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      company: {
        id: company._id,
        name: company.name,
        domain: company.domain,
        industry: company.industry,
        size: company.size,
        phone: company.phone,
        annualRevenue: company.annualRevenue,
        city: company.city,
        country: company.country,
        tags: company.tags,
        custom: company.custom,
        ownerId: (company.ownerId as any)?._id,
        ownerName: (company.ownerId as any)?.name,
        createdAt: company.createdAt,
        updatedAt: company.updatedAt,
      },
      contacts: contacts.map(c => ({
        id: c._id,
        name: `${c.firstName} ${c.lastName}`.trim(),
        email: c.email,
        phone: c.phone,
        jobTitle: c.jobTitle,
        lifecycleStage: c.lifecycleStage,
        ownerName: (c.ownerId as any)?.name,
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

    const updateData = { ...parseResult.data };
    if (updateData.domain) {
      updateData.domain = extractDomain(updateData.domain);
    }

    const company = await Company.findOneAndUpdate(
      { _id: id, workspaceId: req.workspaceId },
      { $set: updateData },
      { new: true }
    );

    if (!company) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }

    res.json({ message: 'Company updated successfully', company });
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

    // Verify new owner exists in workspace
    const user = await User.findOne({
      _id: newOwnerId,
      'memberships.workspaceId': req.workspaceId,
    });
    if (!user) {
      res.status(404).json({ error: 'Selected owner not found in workspace' });
      return;
    }

    await Company.updateMany(
      { _id: { $in: companyIds }, workspaceId: req.workspaceId },
      { $set: { ownerId: newOwnerId } }
    );

    res.json({ message: `Successfully reassigned ${companyIds.length} companies to ${user.name}` });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to reassign companies' });
  }
}
