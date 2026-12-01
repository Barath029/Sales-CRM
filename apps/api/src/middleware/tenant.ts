import { Request, Response, NextFunction } from 'express';
import { query } from '../core/db.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function tenantContext(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'User unauthenticated' });
      return;
    }

    const requestedWorkspaceId = req.headers['x-workspace-id'] as string;
    let targetWorkspaceId: string | undefined;

    if (requestedWorkspaceId && UUID_REGEX.test(requestedWorkspaceId)) {
      targetWorkspaceId = requestedWorkspaceId;
    } else if (req.user.memberships.length > 0) {
      targetWorkspaceId = req.user.memberships[0].workspaceId;
    }

    if (!targetWorkspaceId) {
      res.status(403).json({ error: 'No active workspace found for this user' });
      return;
    }

    const membership = req.user.memberships.find((m) => m.workspaceId === targetWorkspaceId);
    if (!membership) {
      res.status(403).json({ error: 'Access denied: not a member of this workspace' });
      return;
    }

    const wsRes = await query(`SELECT id, status FROM workspaces WHERE id = $1`, [targetWorkspaceId]);
    const workspace = wsRes.rows[0];
    if (!workspace || workspace.status === 'suspended') {
      res.status(403).json({ error: 'Workspace is suspended or does not exist' });
      return;
    }

    req.workspaceId = targetWorkspaceId;
    req.membership = membership;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Failed to verify workspace context' });
  }
}
