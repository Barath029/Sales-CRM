import { Request, Response, NextFunction } from 'express';
import { CorsOptions } from 'cors';
import { config } from '../core/config.js';

/**
 * Security headers middleware (avoids deprecated Permissions-Policy directives like `unload`).
 */
export function securityHeaders(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'self'");
  res.setHeader('X-XSS-Protection', '0');
  if (req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

/**
 * Origin-validated CORS policy using CORS_ORIGIN from .env (supports local dev origins).
 */
export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);

    const allowedOrigins = config.corsOrigin
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);

    for (const vercelHost of [
      process.env.VERCEL_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
      process.env.VERCEL_BRANCH_URL,
    ]) {
      if (vercelHost) {
        allowedOrigins.push(`https://${vercelHost.trim()}`);
      }
    }

    const isLocalDev =
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ||
      /^https?:\/\/(192\.168|172\.\d+|10\.\d+)\.\d+\.\d+(:\d+)?$/i.test(origin);

    if (allowedOrigins.includes(origin) || isLocalDev) {
      return callback(null, true);
    }

    return callback(new Error(`Origin ${origin} not allowed by CORS policy`));
  },
  credentials: true,
};

function createRateLimiter(windowMs: number, maxAttempts: number, message: string) {
  const attempts = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = attempts.get(ip);

    if (!entry || entry.resetAt <= now) {
      attempts.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > maxAttempts) {
      res.status(429).json({ error: message });
      return;
    }

    next();
  };
}

/** Strict limiter for login/register (25 attempts per 15 min per IP). */
export const authRateLimiter = createRateLimiter(
  15 * 60 * 1000,
  25,
  'Too many authentication attempts. Please wait a few minutes and try again.'
);

/** General API limiter (300 requests per minute per IP). */
export const apiRateLimiter = createRateLimiter(
  60 * 1000,
  300,
  'Rate limit exceeded. Please slow down and try again shortly.'
);
