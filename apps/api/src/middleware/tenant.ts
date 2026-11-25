import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Workspace } from '../modules/workspaces/workspace.model.js';

export async function tenantContext(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'User unauthenticated' });
      return;
    }

    // Determine target workspace from header or first membership
    const requestedWorkspaceId = req.headers['x-workspace-id'] as string;
    let targetWorkspaceId: mongoose.Types.ObjectId | undefined;

    if (requestedWorkspaceId && mongoose.Types.ObjectId.isValid(requestedWorkspaceId)) {
      targetWorkspaceId = new mongoose.Types.ObjectId(requestedWorkspaceId);
    } else if (req.user.memberships.length > 0) {
      targetWorkspaceId = req.user.memberships[0].workspaceId;
    }

    if (!targetWorkspaceId) {
      res.status(403).json({ error: 'No active workspace found for this user' });
      return;
    }

    // Find user's membership for this workspace
    const membership = req.user.memberships.find(m => m.workspaceId.toString() === targetWorkspaceId!.toString());
    if (!membership) {
      res.status(403).json({ error: 'Access denied: not a member of this workspace' });
      return;
    }

    const workspace = await Workspace.findById(targetWorkspaceId);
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
