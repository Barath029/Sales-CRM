import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { inviteUserSchema } from '@crm/shared';
import { Workspace } from './workspace.model.js';
import { User } from '../../modules/auth/user.model.js';

export async function getCurrentWorkspace(req: Request, res: Response): Promise<void> {
  try {
    const workspace = await Workspace.findById(req.workspaceId);
    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }

    const memberCount = await User.countDocuments({
      'memberships.workspaceId': req.workspaceId,
      status: { $ne: 'disabled' },
    });

    res.json({
      workspace: {
        id: workspace._id,
        name: workspace.name,
        industry: workspace.industry,
        currency: workspace.currency,
        timezone: workspace.timezone,
        teamSize: workspace.teamSize,
        planId: workspace.planId,
        status: workspace.status,
        onboarding: workspace.onboarding,
        memberCount,
        createdAt: workspace.createdAt,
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

    const workspace = await Workspace.findByIdAndUpdate(
      req.workspaceId,
      {
        ...(name && { name }),
        ...(industry && { industry }),
        ...(currency && { currency }),
        ...(timezone && { timezone }),
        ...(teamSize && { teamSize }),
      },
      { new: true }
    );

    res.json({ message: 'Workspace updated successfully', workspace });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update workspace' });
  }
}

export async function listMembers(req: Request, res: Response): Promise<void> {
  try {
    const users = await User.find({
      'memberships.workspaceId': req.workspaceId,
    }).select('-passwordHash');

    const formatted = users.map(u => {
      const mem = u.memberships.find(m => m.workspaceId.toString() === req.workspaceId!.toString());
      return {
        id: u._id,
        name: u.name,
        email: u.email,
        photoUrl: u.photoUrl,
        status: u.status,
        role: mem?.role || 'viewer',
        scope: mem?.scope || 'own',
        teamId: mem?.teamId,
      };
    });

    res.json({ members: formatted });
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

    let user = await User.findOne({ email });

    if (user) {
      // Check if already a member
      const existingMem = user.memberships.find(m => m.workspaceId.toString() === req.workspaceId!.toString());
      if (existingMem) {
        res.status(409).json({ error: 'User is already a member of this workspace' });
        return;
      }

      user.memberships.push({
        workspaceId: req.workspaceId!,
        role,
        teamId: teamId ? (teamId as any) : undefined,
        scope: role === 'admin' ? 'all' : role === 'sales_manager' ? 'team' : 'own',
      });
      await user.save();
    } else {
      // Create temporary user with invited status
      const tempPassword = Math.random().toString(36).slice(-10);
      const passwordHash = await bcrypt.hash(tempPassword, 10);

      user = await User.create({
        name,
        email,
        passwordHash,
        status: 'invited',
        memberships: [
          {
            workspaceId: req.workspaceId!,
            role,
            teamId: teamId ? (teamId as any) : undefined,
            scope: role === 'admin' ? 'all' : role === 'sales_manager' ? 'team' : 'own',
          },
        ],
      });
    }

    // Update onboarding checklist: teammate invited
    await Workspace.findByIdAndUpdate(req.workspaceId, {
      'onboarding.teammateInvited': true,
    });

    res.status(201).json({
      message: 'Teammate invited successfully',
      member: {
        id: user._id,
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

    const updateField = `onboarding.${step}`;
    const workspace = await Workspace.findByIdAndUpdate(
      req.workspaceId,
      { $set: { [updateField]: completed ?? true } },
      { new: true }
    );

    res.json({ message: 'Onboarding step updated', onboarding: workspace?.onboarding });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update onboarding' });
  }
}
