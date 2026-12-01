import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { inviteUserSchema } from '@crm/shared';
import { query } from '../../core/db.js';

export async function getCurrentWorkspace(req: Request, res: Response): Promise<void> {
  try {
    const wsRes = await query(`SELECT * FROM workspaces WHERE id = $1`, [req.workspaceId]);
    const workspace = wsRes.rows[0];
    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }

    const countRes = await query(
      `SELECT COUNT(*)::int AS count
       FROM user_memberships um
       JOIN users u ON u.id = um.user_id
       WHERE um.workspace_id = $1 AND u.status <> 'disabled'`,
      [req.workspaceId]
    );

    res.json({
      workspace: {
        id: workspace.id,
        name: workspace.name,
        industry: workspace.industry,
        currency: workspace.currency,
        timezone: workspace.timezone,
        teamSize: workspace.team_size,
        planId: workspace.plan_id,
        status: workspace.status,
        onboarding: workspace.onboarding,
        memberCount: countRes.rows[0]?.count || 0,
        createdAt: workspace.created_at,
      },
      currentRole: req.membership?.role,
      currentScope: req.membership?.scope,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to load workspace' });
  }
}

export async function updateWorkspace(req: Request, res: Response): Promise<void> {
  try {
    const { name, industry, currency, timezone, teamSize } = req.body;

    const wsRes = await query(
      `UPDATE workspaces
       SET name = COALESCE($1, name),
           industry = COALESCE($2, industry),
           currency = COALESCE($3, currency),
           timezone = COALESCE($4, timezone),
           team_size = COALESCE($5, team_size),
           updated_at = NOW()
       WHERE id = $6
       RETURNING id, name, industry, currency, timezone, team_size AS "teamSize", plan_id AS "planId", status, onboarding, created_at AS "createdAt"`,
      [name || null, industry || null, currency || null, timezone || null, teamSize || null, req.workspaceId]
    );

    res.json({ message: 'Workspace updated successfully', workspace: wsRes.rows[0] });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update workspace' });
  }
}

export async function listMembers(req: Request, res: Response): Promise<void> {
  try {
    const memRes = await query(
      `SELECT u.id, u.name, u.email, u.photo_url AS "photoUrl", u.status,
              um.role, um.scope, um.team_id AS "teamId"
       FROM user_memberships um
       JOIN users u ON u.id = um.user_id
       WHERE um.workspace_id = $1
       ORDER BY u.created_at ASC`,
      [req.workspaceId]
    );

    res.json({ members: memRes.rows });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve workspace members' });
  }
}

export async function inviteMember(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = inviteUserSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.errors[0].message });
      return;
    }

    const { name, email, role, teamId } = parseResult.data;
    const cleanEmail = email.toLowerCase().trim();
    const scope = role === 'admin' ? 'all' : role === 'sales_manager' ? 'team' : 'own';

    let userRes = await query(`SELECT id, name, email, status FROM users WHERE email = $1`, [cleanEmail]);
    let user = userRes.rows[0];

    if (user) {
      const existingMem = await query(
        `SELECT 1 FROM user_memberships WHERE user_id = $1 AND workspace_id = $2`,
        [user.id, req.workspaceId]
      );
      if (existingMem.rowCount && existingMem.rowCount > 0) {
        res.status(409).json({ error: 'User is already a member of this workspace' });
        return;
      }

      await query(
        `INSERT INTO user_memberships (user_id, workspace_id, role, team_id, scope)
         VALUES ($1, $2, $3, $4, $5)`,
        [user.id, req.workspaceId, role, teamId || null, scope]
      );
    } else {
      const tempPassword = Math.random().toString(36).slice(-10);
      const passwordHash = await bcrypt.hash(tempPassword, 10);

      const created = await query(
        `INSERT INTO users (name, email, password_hash, status)
         VALUES ($1, $2, $3, 'invited')
         RETURNING id, name, email, status`,
        [name, cleanEmail, passwordHash]
      );
      user = created.rows[0];

      await query(
        `INSERT INTO user_memberships (user_id, workspace_id, role, team_id, scope)
         VALUES ($1, $2, $3, $4, $5)`,
        [user.id, req.workspaceId, role, teamId || null, scope]
      );
    }

    await query(
      `UPDATE workspaces
       SET onboarding = jsonb_set(onboarding, '{teammateInvited}', 'true'::jsonb), updated_at = NOW()
       WHERE id = $1`,
      [req.workspaceId]
    );

    res.status(201).json({
      message: 'Teammate invited successfully',
      member: {
        id: user.id,
        name: user.name,
        email: user.email,
        status: user.status,
        role,
      },
    });
  } catch (err: any) {
    console.error('Invite member error:', err);
    res.status(500).json({ error: 'Failed to invite user' });
  }
}

export async function updateOnboardingStep(req: Request, res: Response): Promise<void> {
  try {
    const { step, completed } = req.body;
    if (!step) {
      res.status(400).json({ error: 'Step name is required' });
      return;
    }

    const safeStep = String(step).replace(/[^a-zA-Z0-9_]/g, '');
    const wsRes = await query(
      `UPDATE workspaces
       SET onboarding = jsonb_set(onboarding, $1::text[], $2::jsonb), updated_at = NOW()
       WHERE id = $3
       RETURNING onboarding`,
      [[safeStep], JSON.stringify(completed ?? true), req.workspaceId]
    );

    res.json({ message: 'Onboarding step updated', onboarding: wsRes.rows[0]?.onboarding });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update onboarding' });
  }
}
