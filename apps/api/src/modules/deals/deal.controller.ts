import { Request, Response } from 'express';
import { Deal } from '../../models/Deal.js';
import { Workspace } from '../../models/Workspace.js';
import { Pipeline, DEFAULT_PIPELINE_STAGES } from '../../models/Pipeline.js';

const STAGE_PROBABILITIES: Record<string, number> = {
  new: 10,
  contacted: 20,
  meeting: 40,
  proposal_sent: 60,
  negotiation: 80,
  won: 100,
  lost: 0,
};

export async function listPipelines(req: Request, res: Response): Promise<void> {
  try {
    let pipelines = await Pipeline.find({ workspaceId: req.workspaceId }).sort({ isDefault: -1, createdAt: 1 });
    if (pipelines.length === 0) {
      const defaultPipeline = await Pipeline.create({
        workspaceId: req.workspaceId,
        name: 'Sales Pipeline',
        isDefault: true,
        stages: DEFAULT_PIPELINE_STAGES,
      });
      pipelines = [defaultPipeline];
    }
    res.json({ pipelines });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve pipelines' });
  }
}

export async function createPipeline(req: Request, res: Response): Promise<void> {
  try {
    const { name, stages, isDefault } = req.body;
    if (!name || !Array.isArray(stages) || stages.length === 0) {
      res.status(400).json({ error: 'Pipeline name and stages are required' });
      return;
    }

    if (isDefault) {
      await Pipeline.updateMany({ workspaceId: req.workspaceId }, { isDefault: false });
    }

    const pipeline = await Pipeline.create({
      workspaceId: req.workspaceId,
      name,
      isDefault: isDefault ?? false,
      stages: stages.map((s, idx) => ({
        id: s.id || `stage_${idx + 1}`,
        name: s.name,
        position: idx + 1,
        probability: s.probability ?? 50,
        type: s.type || (s.name.toLowerCase().includes('won') ? 'won' : s.name.toLowerCase().includes('lost') ? 'lost' : 'open'),
      })),
    });

    res.status(201).json({ pipeline });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create pipeline' });
  }
}

export async function setDefaultPipeline(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await Pipeline.updateMany({ workspaceId: req.workspaceId }, { isDefault: false });
    const pipeline = await Pipeline.findOneAndUpdate(
      { _id: id, workspaceId: req.workspaceId },
      { isDefault: true },
      { new: true }
    );
    res.json({ pipeline });
  } catch (err) {
    res.status(500).json({ error: 'Failed to set default pipeline' });
  }
}

export async function listDeals(req: Request, res: Response): Promise<void> {
  try {
    const deals = await Deal.find({ workspaceId: req.workspaceId })
      .populate('companyId', 'name domain')
      .populate('contactId', 'firstName lastName email phone')
      .populate('ownerId', 'name email photoUrl')
      .sort({ createdAt: -1 })
      .lean();

    const formatted = deals.map(d => ({
      id: d._id,
      name: d.name,
      amount: d.amount,
      currency: d.currency,
      stageId: d.stageId,
      probability: d.probability,
      expectedClose: d.expectedClose,
      closedAt: d.closedAt,
      lostReason: d.lostReason,
      lastActivityAt: d.lastActivityAt,
      companyId: (d.companyId as any)?._id,
      companyName: (d.companyId as any)?.name,
      contactId: (d.contactId as any)?._id,
      contactName: d.contactId ? `${(d.contactId as any).firstName} ${(d.contactId as any).lastName}`.trim() : undefined,
      ownerId: (d.ownerId as any)?._id,
      ownerName: (d.ownerId as any)?.name || 'Unassigned',
      isRotting: d.lastActivityAt ? (Date.now() - new Date(d.lastActivityAt).getTime()) > 7 * 24 * 3600 * 1000 : false,
      createdAt: d.createdAt,
    }));

    // Summary calculations
    const openDeals = formatted.filter(d => d.stageId !== 'won' && d.stageId !== 'lost');
    const totalPipelineValue = openDeals.reduce((sum, d) => sum + (d.amount || 0), 0);
    const weightedForecast = openDeals.reduce((sum, d) => sum + ((d.amount || 0) * (d.probability || 0) / 100), 0);
    const wonValue = formatted.filter(d => d.stageId === 'won').reduce((sum, d) => sum + (d.amount || 0), 0);

    res.json({
      deals: formatted,
      metrics: {
        totalPipelineValue,
        weightedForecast: Math.round(weightedForecast),
        wonValue,
        openDealsCount: openDeals.length,
        totalDealsCount: formatted.length,
      },
    });
  } catch (err: any) {
    console.error('List deals error:', err);
    res.status(500).json({ error: 'Failed to retrieve deals' });
  }
}

export async function createDeal(req: Request, res: Response): Promise<void> {
  try {
    const { name, amount, currency, stageId, companyId, contactId, ownerId, expectedClose, lostReason } = req.body;

    if (!name || amount === undefined) {
      res.status(400).json({ error: 'Deal name and amount are required' });
      return;
    }

    const stage = stageId || 'new';
    if (stage === 'lost' && !lostReason) {
      res.status(400).json({ error: 'Lost reason is mandatory when marking a deal as Lost' });
      return;
    }

    const assignedOwner = ownerId || req.user!._id;
    const probability = STAGE_PROBABILITIES[stage] ?? 10;

    const deal = await Deal.create({
      workspaceId: req.workspaceId,
      name,
      amount: Number(amount),
      currency: currency || 'INR',
      stageId: stage,
      probability,
      companyId: companyId ? (companyId as any) : undefined,
      contactId: contactId ? (contactId as any) : undefined,
      ownerId: assignedOwner,
      expectedClose: expectedClose ? new Date(expectedClose) : undefined,
      closedAt: stage === 'won' || stage === 'lost' ? new Date() : undefined,
      lostReason,
      lastActivityAt: new Date(),
    });

    // Mark workspace onboarding step firstDealCreated
    await Workspace.findByIdAndUpdate(req.workspaceId, {
      'onboarding.firstDealCreated': true,
    });

    const populated = await Deal.findById(deal._id)
      .populate('companyId', 'name')
      .populate('contactId', 'firstName lastName')
      .populate('ownerId', 'name');

    res.status(201).json({
      message: 'Deal created successfully',
      deal: {
        id: deal._id,
        name: deal.name,
        amount: deal.amount,
        stageId: deal.stageId,
        probability: deal.probability,
        companyName: (populated?.companyId as any)?.name,
        ownerName: (populated?.ownerId as any)?.name,
      },
    });
  } catch (err: any) {
    console.error('Create deal error:', err);
    res.status(500).json({ error: 'Failed to create deal' });
  }
}

export async function updateDealStage(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { stageId, lostReason, expectedClose } = req.body;

    if (!stageId) {
      res.status(400).json({ error: 'Stage ID is required' });
      return;
    }

    // Stage gating checks from design doc:
    // 1. Proposal Sent requires expected close date
    if (stageId === 'proposal_sent' && !expectedClose) {
      const current = await Deal.findById(id);
      if (!current?.expectedClose) {
        res.status(400).json({ error: 'Expected Close Date is required before moving to Proposal Sent' });
        return;
      }
    }

    // 2. Lost requires lost reason
    if (stageId === 'lost' && !lostReason) {
      res.status(400).json({ error: 'Lost reason is mandatory when marking a deal as Lost' });
      return;
    }

    const probability = STAGE_PROBABILITIES[stageId] ?? 10;
    const closedAt = stageId === 'won' || stageId === 'lost' ? new Date() : undefined;

    const deal = await Deal.findOneAndUpdate(
      { _id: id, workspaceId: req.workspaceId },
      {
        $set: {
          stageId,
          probability,
          ...(lostReason && { lostReason }),
          ...(expectedClose && { expectedClose: new Date(expectedClose) }),
          ...(closedAt && { closedAt }),
          lastActivityAt: new Date(),
        },
      },
      { new: true }
    );

    if (!deal) {
      res.status(404).json({ error: 'Deal not found' });
      return;
    }

    res.json({ message: 'Deal stage updated', deal });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update deal stage' });
  }
}

export async function deleteDeal(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await Deal.findOneAndDelete({ _id: id, workspaceId: req.workspaceId });
    res.json({ message: 'Deal deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete deal' });
  }
}
