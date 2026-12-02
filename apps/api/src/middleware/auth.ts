import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../core/config.js';
import { query } from '../core/db.js';
import { AuthMembership } from '../types/express.d.js';

interface JWTPayload {
  userId: string;
  email: string;
  workspaceId?: string;
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authorization token required' });
      return;
    }

    const token = authHeader.split(' ')[1];
    let decoded: JWTPayload;
    try {
      decoded = jwt.verify(token, config.jwtSecret) as JWTPayload;
    } catch {
      res.status(401).json({ error: 'Invalid or expired authentication token' });
      return;
    }

    const userRes = await query(
      `SELECT id, name, email, timezone, photo_url, email_signature, status
       FROM users WHERE id = $1`,
      [decoded.userId]
    );
    const userRow = userRes.rows[0];

    if (!userRow || userRow.status === 'disabled') {
      res.status(401).json({ error: 'User not found or disabled' });
      return;
    }

    const memRes = await query(
      `SELECT workspace_id, role, team_id, scope
       FROM user_memberships WHERE user_id = $1`,
      [userRow.id]
    );

    const memberships: AuthMembership[] = memRes.rows.map((m) => ({
      workspaceId: m.workspace_id,
      role: m.role,
      teamId: m.team_id || undefined,
      scope: m.scope,
    }));

    req.user = {
      id: userRow.id,
      _id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      timezone: userRow.timezone,
      photoUrl: userRow.photo_url || undefined,
      emailSignature: userRow.email_signature || undefined,
      status: userRow.status,
      memberships,
    };
    next();
  } catch (err) {
    console.error('[Auth] Database error during session verification:', err);
    res.status(503).json({ error: 'Authentication service temporarily unavailable' });
  }
}

export function generateToken(payload: object): string {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}
