import { Request, Response } from 'express';
import { query } from '../../core/db.js';

export async function listActivities(req: Request, res: Response): Promise<void> {
  try {
    const type = req.query.type as string;
    const filter = req.query.filter as string;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const conditions: string[] = ['a.workspace_id = $1'];
    const params: any[] = [req.workspaceId];

    if (type && type !== 'all') {
      params.push(type);
      conditions.push(`a.type = $${params.length}`);
    }

    if (filter === 'today') {
      params.push(startOfToday, endOfToday);
      conditions.push(`a.due_at >= $${params.length - 1} AND a.due_at <= $${params.length} AND a.status <> 'completed'`);
    } else if (filter === 'overdue') {
      params.push(startOfToday);
      conditions.push(`a.due_at < $${params.length} AND a.status <> 'completed'`);
    } else if (filter === 'upcoming') {
      params.push(endOfToday);
      conditions.push(`a.due_at > $${params.length} AND a.status <> 'completed'`);
    } else if (filter === 'completed') {
      conditions.push(`a.status = 'completed'`);
    } else {
      conditions.push(`a.status <> 'completed'`);
    }

    const rowsRes = await query(
      `SELECT a.*,
              u.name AS assignee_name,
              ct.first_name AS contact_first_name, ct.last_name AS contact_last_name,
              co.name AS company_name,
              d.name AS deal_name
       FROM activities a
       LEFT JOIN users u ON u.id = a.assignee_id
       LEFT JOIN contacts ct ON ct.id = a.contact_id
       LEFT JOIN companies co ON co.id = a.company_id
       LEFT JOIN deals d ON d.id = a.deal_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY a.due_at ASC NULLS LAST, a.created_at DESC`,
      params
    );

    const formatted = rowsRes.rows.map((a) => ({
      id: a.id,
      type: a.type,
      subject: a.subject,
      body: a.body,
      dueAt: a.due_at,
      completedAt: a.completed_at,
      status: a.status,
      priority: a.priority,
      outcome: a.outcome,
      durationMinutes: a.duration_minutes,
      assigneeName: a.assignee_name || 'Unassigned',
      contactName: a.contact_first_name
        ? `${a.contact_first_name} ${a.contact_last_name || ''}`.trim()
        : undefined,
      companyName: a.company_name,
      dealName: a.deal_name,
      createdAt: a.created_at,
    }));

    const countsRes = await query(
      `SELECT
         COUNT(*) FILTER (WHERE due_at >= $2 AND due_at <= $3 AND status <> 'completed')::int AS today,
         COUNT(*) FILTER (WHERE due_at < $2 AND status <> 'completed')::int AS overdue,
         COUNT(*) FILTER (WHERE status = 'completed')::int AS completed
       FROM activities
       WHERE workspace_id = $1`,
      [req.workspaceId, startOfToday, endOfToday]
    );
    const counts = countsRes.rows[0] || { today: 0, overdue: 0, completed: 0 };

    res.json({
      activities: formatted,
      counts: {
        today: counts.today,
        overdue: counts.overdue,
        completed: counts.completed,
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

    const inserted = await query(
      `INSERT INTO activities (workspace_id, type, subject, body, due_at, priority, assignee_id, contact_id, company_id, deal_id, outcome, duration_minutes, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'pending')
       RETURNING *`,
      [
        req.workspaceId,
        type,
        subject,
        body || null,
        dueAt ? new Date(dueAt) : null,
        priority || 'medium',
        req.user!.id,
        contactId || null,
        companyId || null,
        dealId || null,
        outcome || null,
        durationMinutes ?? null,
      ]
    );

    if (dealId) {
      await query(`UPDATE deals SET last_activity_at = NOW() WHERE id = $1`, [dealId]);
    }
    if (contactId) {
      await query(`UPDATE contacts SET last_activity_at = NOW() WHERE id = $1`, [contactId]);
    }

    res.status(201).json({ message: 'Activity logged successfully', activity: inserted.rows[0] });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to create activity' });
  }
}

export async function toggleActivityStatus(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { completed } = req.body;

    const updated = await query(
      `UPDATE activities
       SET status = $1,
           completed_at = $2,
           updated_at = NOW()
       WHERE id = $3 AND workspace_id = $4
       RETURNING *`,
      [completed ? 'completed' : 'pending', completed ? new Date() : null, id, req.workspaceId]
    );

    if (!updated.rowCount || updated.rowCount === 0) {
      res.status(404).json({ error: 'Activity not found' });
      return;
    }

    res.json({ message: 'Activity updated', activity: updated.rows[0] });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update activity' });
  }
}

export async function deleteActivity(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const deleted = await query(
      `DELETE FROM activities WHERE id = $1 AND workspace_id = $2 RETURNING id`,
      [id, req.workspaceId]
    );
    if (!deleted.rowCount || deleted.rowCount === 0) {
      res.status(404).json({ error: 'Activity not found' });
      return;
    }
    res.json({ message: 'Activity deleted successfully', deletedId: id });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete activity' });
  }
}
