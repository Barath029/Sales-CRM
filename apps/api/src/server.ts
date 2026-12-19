import path from 'path';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { config } from './core/config.js';
import { connectDB } from './core/db.js';
import { securityHeaders, corsOptions, authRateLimiter, apiRateLimiter } from './middleware/security.js';
import authRoutes from './modules/auth/auth.routes.js';
import workspaceRoutes from './modules/workspaces/workspace.routes.js';
import contactRoutes from './modules/contacts/contact.routes.js';
import companyRoutes from './modules/companies/company.routes.js';
import dealRoutes from './modules/deals/deal.routes.js';
import activityRoutes from './modules/activities/activity.routes.js';
import reportRoutes from './modules/reports/report.routes.js';
import importRoutes from './modules/import-export/import.routes.js';
import assistantRoutes from './modules/assistant/assistant.routes.js';
import { ensureStaticAdmin } from './modules/auth/auth.controller.js';

export const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(securityHeaders);
app.use(cors(corsOptions));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logger
app.use((req, res, next) => {
  console.log(`[HTTP] ${req.method} ${req.url}`);
  next();
});

let readyPromise: Promise<void> | null = null;

export async function ensureAppReady(): Promise<void> {
  if (!readyPromise) {
    readyPromise = (async () => {
      await connectDB();
      await ensureStaticAdmin();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

// Ensure database schema and optional seed admin are ready on serverless cold starts
app.use(async (_req: Request, _res: Response, next) => {
  try {
    await ensureAppReady();
    next();
  } catch (err) {
    next(err);
  }
});

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// REST v1 Endpoints
app.use('/api/v1', apiRateLimiter);
app.use('/api/v1/auth', authRateLimiter, authRoutes);
app.use('/api/v1/workspaces', workspaceRoutes);
app.use('/api/v1/contacts', contactRoutes);
app.use('/api/v1/companies', companyRoutes);
app.use('/api/v1/deals', dealRoutes);
app.use('/api/v1/activities', activityRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/import', importRoutes);
app.use('/api/v1/assistant', assistantRoutes);

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: any) => {
  console.error('[Error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

export async function startServer() {
  await ensureAppReady();
  return app.listen(config.port, '0.0.0.0', () => {
    console.log(`[API] Server listening on http://127.0.0.1:${config.port}`);
  });
}

const entryArg = process.argv[1] ? path.resolve(process.argv[1]) : '';
const isServerEntry =
  entryArg.endsWith(`${path.sep}server.ts`) ||
  entryArg.endsWith(`${path.sep}server.js`) ||
  (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module);

// Start the HTTP listener only when run directly outside Vercel serverless
if (!process.env.VERCEL && isServerEntry) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export default app;
