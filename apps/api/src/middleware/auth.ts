import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../core/config.js';
import { User } from '../modules/auth/user.model.js';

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
    const decoded = jwt.verify(token, config.jwtSecret) as JWTPayload;

    const user = await User.findById(decoded.userId);
    if (!user || user.status === 'disabled') {
      res.status(401).json({ error: 'User not found or disabled' });
      return;
    }

    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export function generateToken(payload: object): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });
}
