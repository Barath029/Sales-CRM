import { Request, Response } from 'express';
import { Activity } from './activity.model.js';
import { Deal } from '../deals/deal.model.js';
import { Contact } from '../contacts/contact.model.js';

export async function listActivities(req: Request, res: Response): Promise<void> {
  try {
    const type = req.query.type as string;
    const filter = req.query.filter as string; // 'all' | 'today' | 'overdue' | 'upcoming'

    const query: any = { workspaceId: req.workspaceId };
    if (type && type !== 'all') query.type = type;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (filter === 'today') {
      query.dueAt = { $gte: startOfToday, $lte: endOfToday };
    } else if (filter === 'overdue') {
      query.dueAt = { $lt: startOfToday };
      query.status = { $ne: 'completed' };
    } else if (filter === 'upcoming') {
      query.dueAt = { $gt: endOfToday };
    }

    const activities = await Activity.find(query)
      .populate('assigneeId', 'name email photoUrl')
      .populate('contactId', 'firstName lastName email')
      .populate('companyId', 'name domain')
      .populate('dealId', 'name amount stageId')
      .sort({ dueAt: 1, createdAt: -1 })
      .lean();

    const formatted = activities.map(a => ({
      id: a._id,
      type: a.type,
      subject: a.subject,
      body: a.body,
      dueAt: a.dueAt,
      completedAt: a.completedAt,
      status: a.status,
      priority: a.priority,
      outcome: a.outcome,
      durationMinutes: a.durationMinutes,
      assigneeName: (a.assigneeId as any)?.name || 'Unassigned',
      contactName: a.contactId ? `${(a.contactId as any).firstName} ${(a.contactId as any).lastName}`.trim() : undefined,
      companyName: (a.companyId as any)?.name,
      dealName: (a.dealId as any)?.name,
      createdAt: a.createdAt,
    }));

    // Task counts
    const todayCount = await Activity.countDocuments({
      workspaceId: req.workspaceId,
      dueAt: { $gte: startOfToday, $lte: endOfToday },
      status: { $ne: 'completed' },
    });

    const overdueCount = await Activity.countDocuments({
      workspaceId: req.workspaceId,
      dueAt: { $lt: startOfToday },
      status: { $ne: 'completed' },
    });

    const completedCount = await Activity.countDocuments({
      workspaceId: req.workspaceId,
      status: 'completed',
    });

    res.json({
      activities: formatted,
      counts: {
        today: todayCount,
        overdue: overdueCount,
        completed: completedCount,
        total: formatted.length,
      },
    });
  } catch (err: any) {
    console.error('List activities error:', err);
    res.status(500).json({ error: 'Failed to retrieve activities' });
  }
}

export async function createActivity(req: Request, res: Response): Promise<void> {
  try {
    const { type, subject, body, dueAt, priority, contactId, companyId, dealId, outcome, durationMinutes } = req.body;

    if (!type || !subject) {
      res.status(400).json({ error: 'Activity type and subject are required' });
      return;
    }

    const activity = await Activity.create({
      workspaceId: req.workspaceId,
      type,
      subject,
      body,
      dueAt: dueAt ? new Date(dueAt) : undefined,
      priority: priority || 'medium',
      assigneeId: req.user!._id,
      contactId: contactId ? (contactId as any) : undefined,
      companyId: companyId ? (companyId as any) : undefined,
      dealId: dealId ? (dealId as any) : undefined,
      outcome,
      durationMinutes,
      status: 'pending',
    });

    // Update last activity date on deal / contact if linked
    if (dealId) {
      await Deal.findByIdAndUpdate(dealId, { lastActivityAt: new Date() });
    }
    if (contactId) {
      await Contact.findByIdAndUpdate(contactId, { lastActivityAt: new Date() });
    }

    res.status(201).json({ message: 'Activity logged successfully', activity });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to create activity' });
  }
}

export async function toggleActivityStatus(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { completed } = req.body;

    const activity = await Activity.findOneAndUpdate(
      { _id: id, workspaceId: req.workspaceId },
      {
        $set: {
          status: completed ? 'completed' : 'pending',
          completedAt: completed ? new Date() : null,
        },
      },
      { new: true }
    );

    if (!activity) {
      res.status(404).json({ error: 'Activity not found' });
      return;
    }

    res.json({ message: 'Activity updated', activity });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update activity' });
  }
}
