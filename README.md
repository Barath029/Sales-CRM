# Sales CRM SaaS

A multi-tenant, full-stack Sales CRM web application built with **React**, **TypeScript**, **Material UI**, **Express**, and **PostgreSQL (Supabase-ready)** in a **pnpm** monorepo.

---

## Tech Stack

- **Frontend (`apps/web`)**: React 18, TypeScript, Vite, Material UI (`@mui/material`), React Router, Axios, SheetJS (`xlsx`)
- **Backend (`apps/api`)**: Node.js, Express, TypeScript (`tsx`), PostgreSQL (`pg`), JWT (`jsonwebtoken`), `bcryptjs`, `zod`
- **Shared (`packages/shared`)**: Zod validation schemas and shared TypeScript types (`@crm/shared`)
- **Database**: PostgreSQL 16+ / Supabase PostgreSQL (Session Pooler with automatic SSL)

---

## Project Structure

```text
├── apps/
│   ├── api/                        # Express REST API (:5000)
│   │   ├── .env.example            # Environment variable template
│   │   ├── src/
│   │   │   ├── core/               # config.ts (.env loader) & db.ts (pg pool + schema)
│   │   │   ├── middleware/         # auth.ts, tenant.ts, security.ts
│   │   │   ├── modules/            # auth, workspaces, contacts, companies, deals, activities, reports, import-export
│   │   │   └── server.ts           # Express app & startup
│   │   └── test/                   # API integration tests
│   └── web/                        # React + Vite SPA (:5173)
│       ├── vite.config.ts          # Proxy + production build hardening (sourcemap: false)
│       └── src/
│           ├── core/               # api/client.ts, auth/AuthContext.tsx, security/consoleShield.ts, theme, utils/currency.ts
│           ├── shared/             # AppLayout.tsx, BulkImportDialog.tsx, CurrencySelect.tsx
│           └── modules/            # dashboard (Today), deals (Pipelines), contacts, companies, activities (Calendar), reports, settings, auth
├── packages/
│   └── shared/                     # Shared Zod schemas & types
├── Docs&Pdf/                       # Architecture diagrams, HLD/LLD, and reports
├── docker-compose.yml              # Local PostgreSQL 16 + Redis services
└── package.json                    # Monorepo scripts
```

---

## Key Features

- **Today Dashboard (`/`)**: Daily operational cockpit showing **Activities Due Today** (with one-click Complete & Remove actions), **Active Pipeline Value**, **Deals Won This Month**, and **Active Pipeline Deals**.
- **Pipelines & Deals (`/deals`)**:
  - Stage-based **Pipeline Board** with native drag-and-drop stage transitions and table view.
  - Multi-pipeline support (**Team Pipelines**) with **Use a Template**, **Use & Edit**, stage reordering, custom **Win %** probabilities, and duplicate-name prevention.
  - Filter deals by **All Deals**, **Open Opportunities**, **Closed Won**, or **Closed Lost** scoped to the active pipeline.
- **Contacts (`/contacts`)**:
  - Searchable directory (1-character instant search) with inline **Lifecycle Stage** dropdowns (`Lead`, `Qualified`, `Customer`, `Lost / Inactive`) and stage filter pills.
  - Duplicate detection on email/phone and contact detail timeline.
- **Companies (`/companies`)**:
  - Account directory with an **Eye** hover preview card showing company size, domain, phone, location, annual revenue, owner, linked people, and deals without leaving the list.
- **Activities & Calendar (`/activities`)**:
  - Unified **Calendar**, **Tasks**, **Events**, and **Calls** tabs with **Month**, **Week**, and **Day** calendar views.
  - Displays scheduled meetings, calls, tasks, and **Deal Closing** targets with priority color-coding (**High** = Red, **Medium** = Orange, **Low** = Yellow), completion toggles, and reminder deletion.
- **Reports (`/reports`)**:
  - Pipeline value, weighted forecast (calculated from stage **Win %**), won revenue, stage funnel, monthly lead ingestion chart, rep activity leaderboard, and **Top Deals Closing Soon**.
- **Bulk CSV / Excel Import & Workspace Cleanup**:
  - Import Contacts, Companies, or Deals from `.csv`, `.xlsx`, and `.xls` with header normalization, duplicate strategies (`Skip` / `Update`), batched SQL inserts, and request cancellation on close.
  - Clean/reset individual entities (**Clear Deals**, **Clear Contacts**, **Clear Companies**) or wipe all workspace records.
- **Workspace & Account Settings (`/settings`)**:
  - Configure workspace name, timezone, and **Default Currency** across 20 world currencies (`INR`, `USD`, `EUR`, `GBP`, `JPY`, `AUD`, `CAD`, `SGD`, etc.) with symbol, country, and locale formatting.
  - Team member invitations, role badges, and **Update Password** security controls.

---

## Getting Started

### 1. Prerequisites
- **Node.js** 18+
- **pnpm** (`npm install -g pnpm`)
- **PostgreSQL** (local PostgreSQL or a **Supabase** PostgreSQL Session Pooler URI)

### 2. Install Dependencies
```bash
pnpm install
```

### 3. Configure Environment Variables
Copy `apps/api/.env.example` to `apps/api/.env` and fill in your values:

```env
PORT=5000
CORS_ORIGIN=http://localhost:5173

# PostgreSQL / Supabase Session Pooler URI (URL-encode special characters like # as %23)
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres

# Optional Supabase API Keys
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# JWT Authentication
JWT_SECRET=replace-with-secure-random-secret
JWT_EXPIRES_IN=7d

# Optional Initial Admin Seed
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=
```

> **Note:** On startup, `apps/api/src/core/db.ts` automatically creates the 9 PostgreSQL tables (`workspaces`, `teams`, `users`, `user_memberships`, `pipelines`, `companies`, `contacts`, `deals`, `activities`) and enables SSL automatically for non-localhost database hosts such as Supabase.

### 4. Run in Development
Start both the API (`http://127.0.0.1:5000`) and Vite frontend (`http://localhost:5173`):

```bash
pnpm dev
```

Or run them individually:
```bash
pnpm --filter "@crm/api" run dev
pnpm --filter "@crm/web" run dev
```

*(Optional)* Start local Postgres & Redis with Docker:
```bash
docker-compose up -d
```

### 5. Build & Type-Check
```bash
pnpm --filter "@crm/api" exec tsc --noEmit
pnpm --filter "@crm/web" exec tsc --noEmit
pnpm build
```

---

## Security & Production Hardening

- **No Hardcoded Secrets**: Database credentials, `JWT_SECRET`, Supabase keys, and optional seed admin credentials are loaded exclusively from `apps/api/.env` (`.env` is gitignored).
- **Authentication & Tenant Isolation**: Every `/api/v1/*` data route enforces `authenticate` (JWT verification + active user check) and `tenantContext` (membership verification + `workspace_id` SQL scoping).
- **Security Headers & Rate Limiting** (`apps/api/src/middleware/security.ts`): Sets `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy`, `Referrer-Policy`, `Permissions-Policy`, removes `X-Powered-By`, validates CORS origins, and applies IP rate limiting (`authRateLimiter` on `/api/v1/auth` and `apiRateLimiter` on `/api/v1`).
- **Frontend DevTools Hardening**: Production builds (`vite build`) disable source maps (`sourcemap: false`), strip `debugger` statements, and initialize `initConsoleShield()` to display a Self-XSS `STOP!` warning in the browser console.

---

## API Overview

| Prefix | Purpose |
| :--- | :--- |
| `GET /health` | API health check |
| `/api/v1/auth` | Register, login, current user (`/me`), and password update (`/change-password`) |
| `/api/v1/workspaces` | Workspace profile, settings, and member invitations |
| `/api/v1/contacts` | Contact CRUD, search, stage filtering, duplicate checks, and merge |
| `/api/v1/companies` | Company CRUD, domain matching, and linked contacts/deals |
| `/api/v1/deals` | Deals CRUD, stage transitions, and custom/template pipelines CRUD |
| `/api/v1/activities` | Tasks, meetings, calls, notes, completion status, and deletion |
| `/api/v1/reports` | Pipeline summary, weighted forecast, lead trends, and rep leaderboard |
| `/api/v1/import` | Batched CSV/Excel bulk import and workspace cleanup |
