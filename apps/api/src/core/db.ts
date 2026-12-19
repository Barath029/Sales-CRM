import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { config } from './config.js';

export let pool: Pool;
let isConnected = false;
let connectPromise: Promise<void> | null = null;

const SCHEMA_SQL = `
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  industry TEXT,
  currency TEXT NOT NULL DEFAULT 'USD',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  team_size TEXT,
  plan_id TEXT NOT NULL DEFAULT 'free' CHECK (plan_id IN ('free', 'starter', 'growth', 'pro')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'trial')),
  onboarding JSONB NOT NULL DEFAULT '{"firstContactAdded":false,"firstDealCreated":false,"teammateInvited":false,"emailConnected":false}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_teams_workspace ON teams(workspace_id);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  photo_url TEXT,
  email_signature TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'disabled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

CREATE TABLE IF NOT EXISTS user_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
  role TEXT NOT NULL DEFAULT 'sales_rep' CHECK (role IN ('admin', 'sales_manager', 'sales_rep', 'viewer')),
  scope TEXT NOT NULL DEFAULT 'own' CHECK (scope IN ('own', 'team', 'all')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, workspace_id)
);
CREATE INDEX IF NOT EXISTS idx_memberships_workspace ON user_memberships(workspace_id);
CREATE INDEX IF NOT EXISTS idx_memberships_user ON user_memberships(user_id);

CREATE TABLE IF NOT EXISTS pipelines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT false,
  stages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pipelines_workspace ON pipelines(workspace_id, is_default DESC, created_at ASC);
DELETE FROM pipelines p
USING pipelines dup
WHERE p.workspace_id = dup.workspace_id
  AND lower(p.name) = lower(dup.name)
  AND p.ctid > dup.ctid;
CREATE UNIQUE INDEX IF NOT EXISTS idx_pipelines_workspace_unique_name ON pipelines(workspace_id, lower(name));

CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  domain TEXT,
  industry TEXT,
  size TEXT,
  phone TEXT,
  annual_revenue NUMERIC(15, 2) DEFAULT 0,
  city TEXT,
  country TEXT,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  custom JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_companies_workspace_name ON companies(workspace_id, lower(name));
CREATE INDEX IF NOT EXISTS idx_companies_workspace_domain ON companies(workspace_id, lower(domain));
CREATE INDEX IF NOT EXISTS idx_companies_owner ON companies(workspace_id, owner_id);

CREATE TABLE IF NOT EXISTS contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL DEFAULT '',
  email TEXT,
  phone TEXT,
  job_title TEXT,
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  lifecycle_stage TEXT NOT NULL DEFAULT 'Lead' CHECK (lifecycle_stage IN ('Lead', 'Qualified', 'Customer', 'Lost / Inactive')),
  source TEXT DEFAULT 'Manual',
  tags TEXT[] NOT NULL DEFAULT '{}',
  do_not_contact BOOLEAN NOT NULL DEFAULT false,
  address JSONB,
  custom JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_activity_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_contacts_workspace_created ON contacts(workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contacts_workspace_email ON contacts(workspace_id, lower(email));
CREATE INDEX IF NOT EXISTS idx_contacts_workspace_phone ON contacts(workspace_id, phone);
CREATE INDEX IF NOT EXISTS idx_contacts_company ON contacts(workspace_id, company_id);

CREATE TABLE IF NOT EXISTS deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  stage_id TEXT NOT NULL DEFAULT 'new',
  probability INTEGER NOT NULL DEFAULT 10 CHECK (probability >= 0 AND probability <= 100),
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  expected_close TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  lost_reason TEXT,
  source TEXT DEFAULT 'Manual',
  tags TEXT[] NOT NULL DEFAULT '{}',
  last_activity_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_deals_workspace_stage ON deals(workspace_id, stage_id);
CREATE INDEX IF NOT EXISTS idx_deals_workspace_owner ON deals(workspace_id, owner_id);

CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('task', 'note', 'call', 'meeting', 'email')),
  subject TEXT NOT NULL,
  body TEXT,
  due_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'overdue')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  assignee_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  deal_id UUID REFERENCES deals(id) ON DELETE SET NULL,
  outcome TEXT,
  duration_minutes INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_activities_workspace_assignee_status ON activities(workspace_id, assignee_id, status);
CREATE INDEX IF NOT EXISTS idx_activities_workspace_due ON activities(workspace_id, due_at);
`;

async function ensureDatabaseExists(connectionUrl: string): Promise<void> {
  const parsed = new URL(connectionUrl);
  const dbName = parsed.pathname.replace(/^\//, '') || 'crm_dev';
  parsed.pathname = '/postgres';

  const adminPool = new Pool({
    connectionString: parsed.toString(),
    connectionTimeoutMillis: 5000,
  });

  try {
    const existing = await adminPool.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );
    if (existing.rowCount === 0) {
      const safeDbName = dbName.replace(/[^a-zA-Z0-9_]/g, '');
      await adminPool.query(`CREATE DATABASE "${safeDbName}"`);
      console.log(`[DB] Created PostgreSQL database "${safeDbName}"`);
    }
  } finally {
    await adminPool.end();
  }
}

function createPool(connectionString: string): Pool {
  const isLocal =
    connectionString.includes('127.0.0.1') ||
    connectionString.includes('localhost');
  const maxConnections = parseInt(
    process.env.PG_POOL_MAX || (process.env.VERCEL ? '3' : '20'),
    10
  );
  const idleTimeoutMillis = process.env.VERCEL ? 10000 : 30000;

  const newPool = new Pool({
    connectionString,
    max: maxConnections,
    idleTimeoutMillis,
    connectionTimeoutMillis: 5000,
    ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
  });
  newPool.on('error', (err) => {
    console.warn('[DB] Idle pool client error (handled):', err.message);
  });
  return newPool;
}

export async function connectDB(): Promise<void> {
  if (isConnected) return;
  if (connectPromise) return connectPromise;

  connectPromise = (async () => {
    try {
      pool = createPool(config.databaseUrl);

      try {
        await pool.query('SELECT 1');
      } catch (err: any) {
        if (err?.code === '3D000') {
          // Database does not exist yet — create it and reconnect
          await pool.end();
          await ensureDatabaseExists(config.databaseUrl);
          pool = createPool(config.databaseUrl);
          await pool.query('SELECT 1');
        } else {
          throw err;
        }
      }

      await pool.query(SCHEMA_SQL);
      isConnected = true;
      console.log(`[DB] Connected to PostgreSQL (${config.databaseUrl.replace(/:[^:@]+@/, ':***@')})`);
    } catch (err) {
      connectPromise = null;
      console.error('[DB] Failed to connect to PostgreSQL:', err);
      throw err;
    }
  })();

  return connectPromise;
}

export async function query<T extends QueryResultRow = any>(
  text: string,
  params?: any[]
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function disconnectDB(): Promise<void> {
  if (!isConnected || !pool) return;
  await pool.end();
  isConnected = false;
  connectPromise = null;
  console.log('[DB] Disconnected from PostgreSQL');
}
