import { Request, Response } from 'express';
import { query } from '../../core/db.js';
import { DEFAULT_PIPELINE_STAGES } from './pipeline.model.js';

const STAGE_PROBABILITIES: Record<string, number> = {
  new: 10,
  contacted: 20,
  meeting: 40,
  proposal_sent: 60,
  negotiation: 80,
  won: 100,
  lost: 0,
};

async function resolveStageInfo(
  workspaceId: string | undefined,
  stageId: string
): Promise<{ probability: number; type: 'open' | 'won' | 'lost' }> {
  if (workspaceId) {
    const pRes = await query(`SELECT stages FROM pipelines WHERE workspace_id = $1`, [workspaceId]);
    for (const row of pRes.rows) {
      const stages = Array.isArray(row.stages) ? row.stages : [];
      const match = stages.find((s: any) => s.id === stageId);
      if (match) {
        const prob =
          match.probability !== undefined && match.probability !== null
            ? Number(match.probability)
            : STAGE_PROBABILITIES[stageId] ?? 10;
        const type: 'open' | 'won' | 'lost' =
          match.type === 'won' || match.type === 'lost'
            ? match.type
            : stageId === 'won'
            ? 'won'
            : stageId === 'lost'
            ? 'lost'
            : 'open';
        return { probability: prob, type };
      }
    }
  }
  return {
    probability: STAGE_PROBABILITIES[stageId] ?? 10,
    type: stageId === 'won' ? 'won' : stageId === 'lost' ? 'lost' : 'open',
  };
}

function formatPipeline(p: any) {
  return {
    id: p.id,
    _id: p.id,
    workspaceId: p.workspace_id,
    name: p.name,
    isDefault: p.is_default,
    stages: p.stages || [],
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  };
}

export async function listPipelines(req: Request, res: Response): Promise<void> {
  try {
    let pRes = await query(
      `SELECT * FROM pipelines WHERE workspace_id = $1 ORDER BY is_default DESC, created_at ASC`,
      [req.workspaceId]
    );
    if (!pRes.rowCount || pRes.rowCount === 0) {
      pRes = await query(
        `INSERT INTO pipelines (workspace_id, name, is_default, stages)
         VALUES ($1, 'Sales Pipeline', true, $2::jsonb)
         RETURNING *`,
        [req.workspaceId, JSON.stringify(DEFAULT_PIPELINE_STAGES)]
      );
    }
    res.json({ pipelines: pRes.rows.map(formatPipeline) });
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

    const cleanName = String(name).trim();
    const existingRes = await query(
      `SELECT * FROM pipelines WHERE workspace_id = $1 AND lower(name) = lower($2) LIMIT 1`,
      [req.workspaceId, cleanName]
    );

    if (existingRes.rows[0]) {
      res.status(409).json({
        error: `Pipeline "${cleanName}" already exists in this workspace.`,
        pipeline: formatPipeline(existingRes.rows[0]),
        alreadyExists: true,
      });
      return;
    }

    if (isDefault) {
      await query(`UPDATE pipelines SET is_default = false WHERE workspace_id = $1`, [req.workspaceId]);
    }

    const mappedStages = stages.map((s: any, idx: number) => ({
      id: s.id || `stage_${idx + 1}`,
      name: s.name,
      position: idx + 1,
      probability: s.probability ?? 50,
      type:
        s.type ||
        (s.name.toLowerCase().includes('won') ? 'won' : s.name.toLowerCase().includes('lost') ? 'lost' : 'open'),
    }));

    const inserted = await query(
      `INSERT INTO pipelines (workspace_id, name, is_default, stages)
       VALUES ($1, $2, $3, $4::jsonb)
       RETURNING *`,
      [req.workspaceId, cleanName, isDefault ?? false, JSON.stringify(mappedStages)]
    );

    res.status(201).json({ pipeline: formatPipeline(inserted.rows[0]), alreadyExists: false });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create pipeline' });
  }
}

export async function updatePipeline(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { name, stages } = req.body;

    if (!name && !Array.isArray(stages)) {
      res.status(400).json({ error: 'Pipeline name or stages required' });
      return;
    }

    const cleanName = name ? String(name).trim() : null;
    if (cleanName) {
      const dupRes = await query(
        `SELECT id FROM pipelines WHERE workspace_id = $1 AND lower(name) = lower($2) AND id <> $3 LIMIT 1`,
        [req.workspaceId, cleanName, id]
      );
      if (dupRes.rows[0]) {
        res.status(409).json({ error: `Pipeline "${cleanName}" already exists in this workspace.` });
        return;
      }
    }

    const mappedStages = Array.isArray(stages)
      ? stages.map((s: any, idx: number) => ({
          id: s.id || `stage_${idx + 1}`,
          name: String(s.name || `Stage ${idx + 1}`).trim(),
          position: idx + 1,
          color: s.color || undefined,
          probability: s.probability ?? 50,
          type:
            s.type ||
            (String(s.name || '').toLowerCase().includes('won')
              ? 'won'
              : String(s.name || '').toLowerCase().includes('lost')
              ? 'lost'
              : 'open'),
        }))
      : null;

    const updated = await query(
      `UPDATE pipelines
       SET name = COALESCE($1, name),
           stages = COALESCE($2::jsonb, stages),
           updated_at = NOW()
       WHERE id = $3 AND workspace_id = $4
       RETURNING *`,
      [cleanName, mappedStages ? JSON.stringify(mappedStages) : null, id, req.workspaceId]
    );

    if (!updated.rowCount || updated.rowCount === 0) {
      res.status(404).json({ error: 'Pipeline not found' });
      return;
    }

    if (mappedStages) {
      for (const st of mappedStages) {
        await query(
          `UPDATE deals SET probability = $1, updated_at = NOW() WHERE workspace_id = $2 AND stage_id = $3`,
          [st.probability, req.workspaceId, st.id]
        );
      }
    }

    res.json({ pipeline: formatPipeline(updated.rows[0]) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update pipeline' });
  }
}

export async function deletePipeline(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const countRes = await query(
      `SELECT COUNT(*)::int AS count FROM pipelines WHERE workspace_id = $1`,
      [req.workspaceId]
    );
    if ((countRes.rows[0]?.count || 0) <= 1) {
      res.status(400).json({ error: 'Cannot delete the last remaining pipeline' });
      return;
    }

    const deleted = await query(
      `DELETE FROM pipelines WHERE id = $1 AND workspace_id = $2 RETURNING *`,
      [id, req.workspaceId]
    );
    if (!deleted.rowCount || deleted.rowCount === 0) {
      res.status(404).json({ error: 'Pipeline not found' });
      return;
    }

    if (deleted.rows[0].is_default) {
      await query(
        `UPDATE pipelines SET is_default = true, updated_at = NOW()
         WHERE id = (SELECT id FROM pipelines WHERE workspace_id = $1 ORDER BY created_at ASC LIMIT 1)`,
        [req.workspaceId]
      );
    }

    res.json({ message: 'Pipeline deleted successfully', deletedId: id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete pipeline' });
  }
}

export async function setDefaultPipeline(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await query(`UPDATE pipelines SET is_default = false WHERE workspace_id = $1`, [req.workspaceId]);
    const updated = await query(
      `UPDATE pipelines SET is_default = true, updated_at = NOW()
       WHERE id = $1 AND workspace_id = $2
       RETURNING *`,
      [id, req.workspaceId]
    );
    res.json({ pipeline: updated.rows[0] ? formatPipeline(updated.rows[0]) : null });
  } catch (err) {
    res.status(500).json({ error: 'Failed to set default pipeline' });
  }
}

export async function listDeals(req: Request, res: Response): Promise<void> {
  try {
    const rowsRes = await query(
      `SELECT d.*,
              co.name AS company_name,
              ct.first_name AS contact_first_name, ct.last_name AS contact_last_name,
              u.name AS owner_name
       FROM deals d
       LEFT JOIN companies co ON co.id = d.company_id
       LEFT JOIN contacts ct ON ct.id = d.contact_id
       LEFT JOIN users u ON u.id = d.owner_id
       WHERE d.workspace_id = $1
       ORDER BY d.created_at DESC`,
      [req.workspaceId]
    );

    const formatted = rowsRes.rows.map((d) => ({
      id: d.id,
      name: d.name,
      amount: Number(d.amount || 0),
      currency: d.currency,
      stageId: d.stage_id,
      probability: d.probability,
      expectedClose: d.expected_close,
      closedAt: d.closed_at,
      lostReason: d.lost_reason,
      lastActivityAt: d.last_activity_at,
      companyId: d.company_id,
      companyName: d.company_name,
      contactId: d.contact_id,
      contactName: d.contact_first_name
        ? `${d.contact_first_name} ${d.contact_last_name || ''}`.trim()
        : undefined,
      ownerId: d.owner_id,
      ownerName: d.owner_name || 'Unassigned',
      isRotting: d.last_activity_at
        ? Date.now() - new Date(d.last_activity_at).getTime() > 7 * 24 * 3600 * 1000
        : false,
      createdAt: d.created_at,
    }));

    const openDeals = formatted.filter((d) => d.stageId !== 'won' && d.stageId !== 'lost');
    const totalPipelineValue = openDeals.reduce((sum, d) => sum + d.amount, 0);
    const weightedForecast = openDeals.reduce((sum, d) => sum + (d.amount * (d.probability || 0)) / 100, 0);
    const wonValue = formatted.filter((d) => d.stageId === 'won').reduce((sum, d) => sum + d.amount, 0);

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

    const assignedOwner = ownerId || req.user!.id;
    const stageInfo = await resolveStageInfo(req.workspaceId, stage);
    const probability = stageInfo.probability;
    const closedAt = stageInfo.type === 'won' || stageInfo.type === 'lost' ? new Date() : null;

    const inserted = await query(
      `INSERT INTO deals (workspace_id, name, amount, currency, stage_id, probability, company_id, contact_id, owner_id, expected_close, closed_at, lost_reason, last_activity_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
       RETURNING *`,
      [
        req.workspaceId,
        name,
        Number(amount),
        currency || 'INR',
        stage,
        probability,
        companyId || null,
        contactId || null,
        assignedOwner,
        expectedClose ? new Date(expectedClose) : null,
        closedAt,
        lostReason || null,
      ]
    );
    const deal = inserted.rows[0];

    await query(
      `UPDATE workspaces
       SET onboarding = jsonb_set(onboarding, '{firstDealCreated}', 'true'::jsonb), updated_at = NOW()
       WHERE id = $1`,
      [req.workspaceId]
    );

    const popRes = await query(
      `SELECT co.name AS company_name, u.name AS owner_name
       FROM deals d
       LEFT JOIN companies co ON co.id = d.company_id
       LEFT JOIN users u ON u.id = d.owner_id
       WHERE d.id = $1`,
      [deal.id]
    );

    res.status(201).json({
      message: 'Deal created successfully',
      deal: {
        id: deal.id,
        name: deal.name,
        amount: Number(deal.amount),
        stageId: deal.stage_id,
        probability: deal.probability,
        companyName: popRes.rows[0]?.company_name,
        ownerName: popRes.rows[0]?.owner_name,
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

    if (stageId === 'proposal_sent' && !expectedClose) {
      const curRes = await query(`SELECT expected_close FROM deals WHERE id = $1 AND workspace_id = $2`, [
        id,
        req.workspaceId,
      ]);
      if (!curRes.rows[0]?.expected_close) {
        res.status(400).json({ error: 'Expected Close Date is required before moving to Proposal Sent' });
        return;
      }
    }

    if (stageId === 'lost' && !lostReason) {
      res.status(400).json({ error: 'Lost reason is mandatory when marking a deal as Lost' });
      return;
    }

    const stageInfo = await resolveStageInfo(req.workspaceId, stageId);
    const probability = stageInfo.probability;
    const closedAt = stageInfo.type === 'won' || stageInfo.type === 'lost' ? new Date() : null;

    const updated = await query(
      `UPDATE deals
       SET stage_id = $1,
           probability = $2,
           lost_reason = COALESCE($3, lost_reason),
           expected_close = COALESCE($4, expected_close),
           closed_at = COALESCE($5, closed_at),
           last_activity_at = NOW(),
           updated_at = NOW()
       WHERE id = $6 AND workspace_id = $7
       RETURNING *`,
      [
        stageId,
        probability,
        lostReason || null,
        expectedClose ? new Date(expectedClose) : null,
        closedAt,
        id,
        req.workspaceId,
      ]
    );

    if (!updated.rowCount || updated.rowCount === 0) {
      res.status(404).json({ error: 'Deal not found' });
      return;
    }

    res.json({ message: 'Deal stage updated', deal: updated.rows[0] });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update deal stage' });
  }
}

export async function deleteDeal(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await query(`DELETE FROM deals WHERE id = $1 AND workspace_id = $2`, [id, req.workspaceId]);
    res.json({ message: 'Deal deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete deal' });
  }
}
