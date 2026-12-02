import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { registerSchema, loginSchema } from '@crm/shared';
import { query, withTransaction } from '../../core/db.js';
import { config } from '../../core/config.js';
import { DEFAULT_PIPELINE_STAGES } from '../deals/pipeline.model.js';
import { generateToken } from '../../middleware/auth.js';

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = registerSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.errors[0].message });
      return;
    }

    const { name, email, password, companyName, currency, timezone, industry, teamSize } = parseResult.data;
    const cleanEmail = email.toLowerCase().trim();

    const existingUser = await query(`SELECT id FROM users WHERE email = $1`, [cleanEmail]);
    if (existingUser.rowCount && existingUser.rowCount > 0) {
      res.status(409).json({ error: 'User with this email already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const { workspace, user } = await withTransaction(async (client) => {
      const wsRes = await client.query(
        `INSERT INTO workspaces (name, currency, timezone, industry, team_size, plan_id, status)
         VALUES ($1, $2, $3, $4, $5, 'free', 'active')
         RETURNING id, name, currency, timezone, plan_id, onboarding`,
        [companyName, currency || 'USD', timezone || 'UTC', industry || null, teamSize || null]
      );
      const workspace = wsRes.rows[0];

      const userRes = await client.query(
        `INSERT INTO users (name, email, password_hash, timezone, status)
         VALUES ($1, $2, $3, $4, 'active')
         RETURNING id, name, email, timezone, status`,
        [name, cleanEmail, passwordHash, timezone || 'UTC']
      );
      const user = userRes.rows[0];

      await client.query(
        `INSERT INTO user_memberships (user_id, workspace_id, role, scope)
         VALUES ($1, $2, 'admin', 'all')`,
        [user.id, workspace.id]
      );

      await client.query(
        `INSERT INTO pipelines (workspace_id, name, is_default, stages)
         VALUES ($1, 'Sales Pipeline', true, $2::jsonb)`,
        [workspace.id, JSON.stringify(DEFAULT_PIPELINE_STAGES)]
      );

      return { workspace, user };
    });

    const token = generateToken({
      userId: user.id,
      email: user.email,
      workspaceId: workspace.id,
    });

    res.status(201).json({
      message: 'Workspace and account created successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        timezone: user.timezone,
        status: user.status,
      },
      workspace: {
        id: workspace.id,
        name: workspace.name,
        currency: workspace.currency,
        timezone: workspace.timezone,
        planId: workspace.plan_id,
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
    const staticEmail = config.seedAdmin.email;
    const staticPassword = config.seedAdmin.password;
    if (!staticEmail || !staticPassword) {
      return;
    }

    const userRes = await query(`SELECT id FROM users WHERE email = $1`, [staticEmail]);
    const wsRes = await query(`SELECT id FROM workspaces WHERE name = 'Global Solutions' LIMIT 1`);

    let workspaceId = wsRes.rows[0]?.id;

    if (!workspaceId) {
      const createdWs = await query(
        `INSERT INTO workspaces (name, currency, timezone, industry, team_size, plan_id, status)
         VALUES ('Global Solutions', 'INR', 'Asia/Kolkata', 'Software / SaaS', '10-50', 'pro', 'active')
         RETURNING id`
      );
      workspaceId = createdWs.rows[0].id;

      await query(
        `INSERT INTO pipelines (workspace_id, name, is_default, stages)
         VALUES ($1, 'Sales Pipeline', true, $2::jsonb)`,
        [workspaceId, JSON.stringify(DEFAULT_PIPELINE_STAGES)]
      );
    }

    if (!userRes.rowCount || userRes.rowCount === 0) {
      console.log(`[Seed] Provisioning initial admin account (${staticEmail})...`);
      const passwordHash = await bcrypt.hash(staticPassword, 10);
      const createdUser = await query(
        `INSERT INTO users (name, email, password_hash, timezone, status)
         VALUES ('Admin User', $1, $2, 'Asia/Kolkata', 'active')
         RETURNING id`,
        [staticEmail, passwordHash]
      );
      await query(
        `INSERT INTO user_memberships (user_id, workspace_id, role, scope)
         VALUES ($1, $2, 'admin', 'all')
         ON CONFLICT (user_id, workspace_id) DO NOTHING`,
        [createdUser.rows[0].id, workspaceId]
      );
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

    const userRes = await query(
      `SELECT id, name, email, password_hash, timezone, photo_url, email_signature, status
       FROM users WHERE email = $1`,
      [cleanEmail]
    );
    const user = userRes.rows[0];
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    if (user.status === 'disabled') {
      res.status(403).json({ error: 'Account is disabled. Contact your workspace administrator.' });
      return;
    }

    const memRes = await query(
      `SELECT workspace_id, role, scope, team_id
       FROM user_memberships WHERE user_id = $1 ORDER BY created_at ASC`,
      [user.id]
    );
    if (!memRes.rowCount || memRes.rowCount === 0) {
      res.status(403).json({ error: 'No workspace memberships assigned.' });
      return;
    }

    const primaryMembership = memRes.rows[0];
    const wsRes = await query(
      `SELECT id, name, currency, timezone, plan_id, onboarding
       FROM workspaces WHERE id = $1`,
      [primaryMembership.workspace_id]
    );
    const workspace = wsRes.rows[0];

    const token = generateToken({
      userId: user.id,
      email: user.email,
      workspaceId: primaryMembership.workspace_id,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        timezone: user.timezone,
        photoUrl: user.photo_url,
        emailSignature: user.email_signature,
      },
      workspace: workspace
        ? {
            id: workspace.id,
            name: workspace.name,
            currency: workspace.currency,
            timezone: workspace.timezone,
            planId: workspace.plan_id,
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

    const workspaceIds = req.user.memberships.map((m) => m.workspaceId);
    const wsRes = await query(
      `SELECT id, name, currency, timezone, plan_id, onboarding
       FROM workspaces WHERE id = ANY($1::uuid[])`,
      [workspaceIds]
    );

    res.json({
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        timezone: req.user.timezone,
        photoUrl: req.user.photoUrl,
        emailSignature: req.user.emailSignature,
      },
      memberships: req.user.memberships,
      workspaces: wsRes.rows.map((w) => ({
        id: w.id,
        name: w.name,
        currency: w.currency,
        timezone: w.timezone,
        planId: w.plan_id,
        onboarding: w.onboarding,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve user profile' });
  }
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthenticated' });
      return;
    }

    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 8) {
      res.status(400).json({ error: 'Current password and a new password (min 8 characters) are required' });
      return;
    }

    const userRes = await query(`SELECT password_hash FROM users WHERE id = $1`, [req.user.id]);
    const userRow = userRes.rows[0];
    if (!userRow) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const valid = await bcrypt.compare(String(currentPassword), userRow.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Current password is incorrect' });
      return;
    }

    const newHash = await bcrypt.hash(String(newPassword), 10);
    await query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [
      newHash,
      req.user.id,
    ]);

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Failed to update password' });
  }
}
