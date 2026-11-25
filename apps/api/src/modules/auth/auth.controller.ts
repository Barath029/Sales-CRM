import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { registerSchema, loginSchema } from '@crm/shared';
import { User } from '../../modules/auth/user.model.js';
import { Workspace } from '../workspaces/workspace.model.js';
import { Pipeline, DEFAULT_PIPELINE_STAGES } from '../deals/pipeline.model.js';
import { generateToken } from '../../middleware/auth.js';

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = registerSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.errors[0].message });
      return;
    }

    const { name, email, password, companyName, currency, timezone, industry, teamSize } = parseResult.data;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(409).json({ error: 'User with this email already exists' });
      return;
    }

    // 1. Create Workspace
    const workspace = await Workspace.create({
      name: companyName,
      currency: currency || 'USD',
      timezone: timezone || 'UTC',
      industry,
      teamSize,
      planId: 'free',
      status: 'active',
      onboarding: {
        firstContactAdded: false,
        firstDealCreated: false,
        teammateInvited: false,
        emailConnected: false,
      },
    });

    // 2. Hash Password
    const passwordHash = await bcrypt.hash(password, 10);

    // 3. Create User with Admin Membership
    const user = await User.create({
      name,
      email,
      passwordHash,
      timezone: timezone || 'UTC',
      status: 'active',
      memberships: [
        {
          workspaceId: workspace._id,
          role: 'admin',
          scope: 'all',
        },
      ],
    });

    // 4. Seed Default Pipeline for Workspace
    await Pipeline.create({
      workspaceId: workspace._id,
      name: 'Sales Pipeline',
      isDefault: true,
      stages: DEFAULT_PIPELINE_STAGES,
    });

    // 5. Generate Auth Token
    const token = generateToken({
      userId: user._id.toString(),
      email: user.email,
      workspaceId: workspace._id.toString(),
    });

    res.status(201).json({
      message: 'Workspace and account created successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        timezone: user.timezone,
        status: user.status,
      },
      workspace: {
        id: workspace._id,
        name: workspace.name,
        currency: workspace.currency,
        timezone: workspace.timezone,
        planId: workspace.planId,
        onboarding: workspace.onboarding,
      },
      role: 'admin',
      scope: 'all',
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Failed to create account and workspace' });
  }
}

export async function ensureStaticAdmin(): Promise<void> {
  try {
    const staticEmail = 'admin123@gmail.com';
    let user = await User.findOne({ email: staticEmail });
    let workspace = await Workspace.findOne({ name: 'Global Solutions' });

    if (!workspace) {
      workspace = await Workspace.create({
        name: 'Global Solutions',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        industry: 'Software / SaaS',
        teamSize: '10-50',
        planId: 'pro',
        status: 'active',
        onboarding: {
          firstContactAdded: false,
          firstDealCreated: false,
          teammateInvited: false,
          emailConnected: false,
        },
      });

      await Pipeline.create({
        workspaceId: workspace._id,
        name: 'Sales Pipeline',
        isDefault: true,
        stages: DEFAULT_PIPELINE_STAGES,
      });
    }

    if (!user) {
      console.log('[Seed] Provisioning static test admin account (admin123@gmail.com)...');
      const passwordHash = await bcrypt.hash('password123', 10);
      user = await User.create({
        name: 'Admin User',
        email: staticEmail,
        passwordHash,
        timezone: 'Asia/Kolkata',
        status: 'active',
        memberships: [
          {
            workspaceId: workspace._id,
            role: 'admin',
            scope: 'all',
          },
        ],
      });
      console.log('[Seed] Clean workspace initialized without dummy data for Global Solutions.');
    }

    console.log('[Seed] Admin account ready.');
  } catch (err) {
    console.warn('[Seed] Warning: Failed to seed clean static admin:', err);
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.errors[0].message });
      return;
    }

    const { email, password } = parseResult.data;
    const cleanEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    if (user.status === 'disabled') {
      res.status(403).json({ error: 'Account is disabled. Contact your workspace administrator.' });
      return;
    }

    if (!user.memberships || user.memberships.length === 0) {
      res.status(403).json({ error: 'No workspace memberships assigned.' });
      return;
    }

    // Default to first workspace
    const primaryMembership = user.memberships[0];
    const workspace = await Workspace.findById(primaryMembership.workspaceId);

    const token = generateToken({
      userId: user._id.toString(),
      email: user.email,
      workspaceId: primaryMembership.workspaceId.toString(),
    });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        timezone: user.timezone,
        photoUrl: user.photoUrl,
        emailSignature: user.emailSignature,
      },
      workspace: workspace
        ? {
            id: workspace._id,
            name: workspace.name,
            currency: workspace.currency,
            timezone: workspace.timezone,
            planId: workspace.planId,
            onboarding: workspace.onboarding,
          }
        : null,
      role: primaryMembership.role,
      scope: primaryMembership.scope,
    });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Authentication failed' });
  }
}

export async function me(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthenticated' });
      return;
    }

    const workspaceIds = req.user.memberships.map(m => m.workspaceId);
    const workspaces = await Workspace.find({ _id: { $in: workspaceIds } });

    res.json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        timezone: req.user.timezone,
        photoUrl: req.user.photoUrl,
        emailSignature: req.user.emailSignature,
      },
      memberships: req.user.memberships,
      workspaces: workspaces.map(w => ({
        id: w._id,
        name: w.name,
        currency: w.currency,
        timezone: w.timezone,
        planId: w.planId,
        onboarding: w.onboarding,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve user profile' });
  }
}
