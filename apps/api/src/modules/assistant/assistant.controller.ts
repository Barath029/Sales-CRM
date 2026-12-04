import { Request, Response } from 'express';
import { config } from '../../core/config.js';
import { query } from '../../core/db.js';

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

const CRM_KNOWLEDGE_BASE = `
You are Aussie, the Sales CRM AI assistant. Answer concisely and helpfully using headings and short bullet points.
Modules:
- Today (/): Due activities, active pipeline value, won deals, win rate.
- Pipelines (/deals): Pipeline Board (drag-drop or Advance/Complete), Matrix Grid, Table View, Templates, Closed Deals drawer.
- Contacts (/contacts): Smart views, instant search, Lifecycle Stage (Lead, Qualified, Customer, Lost / Inactive), click-to-call.
- Companies (/companies): Accounts list/grid, employee count, owner, linked contacts & deals.
- Activities (/activities): Calendar (Month/Week/Day) & Tasks/Events/Calls tabs; High=Red, Medium=Orange, Low=Yellow; Deal Closing targets.
- Reports (/reports): Pipeline value, weighted forecast, stage funnel, lead chart, Top Deals Closing Soon.
- Import: Top bar Import Data (.csv/.xlsx/.xls).
- Settings (/settings): Currencies, team invites, Update Password.
Rules: Answer using the live workspace database context provided below when the user asks about their deals, contacts, companies, revenue, or activities. Never invent numbers or records not in the context.
`.trim();

const STOP_WORDS = new Set([
  'what', 'which', 'show', 'tell', 'give', 'list', 'find', 'search', 'about', 'with', 'from',
  'have', 'this', 'that', 'they', 'them', 'there', 'their', 'many', 'much', 'deals', 'deal',
  'contacts', 'contact', 'companies', 'company', 'activities', 'activity', 'tasks', 'task',
  'pipeline', 'won', 'open', 'closed', 'overdue', 'today', 'revenue', 'value', 'total', 'aussie',
]);

function extractSearchTerm(message: string): string | null {
  const tokens = message
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t.toLowerCase()));
  return tokens.length > 0 ? tokens[0] : null;
}

interface WorkspaceSnapshot {
  workspaceName: string;
  currency: string;
  timezone: string;
  counts: {
    contacts: number;
    companies: number;
    deals: number;
    openActivities: number;
    overdueActivities: number;
    todayActivities: number;
  };
  dealStats: {
    openCount: number;
    openValue: number;
    wonCount: number;
    wonValue: number;
    lostCount: number;
  };
  recentDeals: any[];
  openActivities: any[];
  matchedRecords: {
    deals: any[];
    contacts: any[];
    companies: any[];
  };
}

function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(amount || 0);
  } catch {
    return `${currency || 'INR'} ${amount || 0}`;
  }
}

function buildFallbackReply(userMessage: string, snap: WorkspaceSnapshot): string {
  const q = userMessage.toLowerCase();
  const fmt = (n: number) => formatMoney(n, snap.currency);

  if (
    q.includes('deal') ||
    q.includes('revenue') ||
    q.includes('pipeline') ||
    q.includes('won') ||
    q.includes('closed') ||
    q.includes('sales')
  ) {
    const dealLines = snap.recentDeals
      .slice(0, 6)
      .map(
        (d) =>
          `- **${d.name}** (${fmt(Number(d.amount || 0))}) — Stage: \`${d.stage_id}\`${d.company_name ? ` • ${d.company_name}` : ''}`
      )
      .join('\n');

    return `### Deals & Pipeline Summary (${snap.workspaceName})\n- **Open Deals**: ${snap.dealStats.openCount} (${fmt(snap.dealStats.openValue)})\n- **Won / Closed Deals**: ${snap.dealStats.wonCount} (${fmt(snap.dealStats.wonValue)})\n- **Lost Deals**: ${snap.dealStats.lostCount}\n\n${dealLines ? `**Recent Deals:**\n${dealLines}` : 'No deals found yet.'}`;
  }

  if (
    q.includes('activity') ||
    q.includes('activities') ||
    q.includes('task') ||
    q.includes('call') ||
    q.includes('meeting') ||
    q.includes('overdue') ||
    q.includes('due') ||
    q.includes('reminder')
  ) {
    const actLines = snap.openActivities
      .slice(0, 6)
      .map(
        (a) =>
          `- **${a.subject}** (${(a.type || 'task').toUpperCase()}, Priority: ${a.priority || 'medium'})${a.due_at ? ` • Due ${new Date(a.due_at).toLocaleDateString()}` : ''}`
      )
      .join('\n');

    return `### Activities & Reminders (${snap.workspaceName})\n- **Open Activities**: ${snap.counts.openActivities}\n- **Due Today**: ${snap.counts.todayActivities}\n- **Overdue**: ${snap.counts.overdueActivities}\n\n${actLines ? `**Upcoming / Open Items:**\n${actLines}` : 'All caught up — no open activities!'}`;
  }

  if (
    snap.matchedRecords.deals.length > 0 ||
    snap.matchedRecords.contacts.length > 0 ||
    snap.matchedRecords.companies.length > 0
  ) {
    const parts: string[] = [];
    if (snap.matchedRecords.deals.length > 0) {
      parts.push(
        `**Matching Deals:**\n` +
          snap.matchedRecords.deals
            .map((d) => `- **${d.name}** (${fmt(Number(d.amount || 0))}) • Stage: \`${d.stage_id}\``)
            .join('\n')
      );
    }
    if (snap.matchedRecords.contacts.length > 0) {
      parts.push(
        `**Matching Contacts:**\n` +
          snap.matchedRecords.contacts
            .map((c) => `- **${`${c.first_name || ''} ${c.last_name || ''}`.trim()}** (${c.lifecycle_stage || 'Lead'})${c.email ? ` • ${c.email}` : ''}`)
            .join('\n')
      );
    }
    if (snap.matchedRecords.companies.length > 0) {
      parts.push(
        `**Matching Companies:**\n` +
          snap.matchedRecords.companies
            .map((co) => `- **${co.name}**${co.industry ? ` (${co.industry})` : ''}${co.size ? ` • ${co.size} employees` : ''}`)
            .join('\n')
      );
    }
    return `### Matching CRM Records\n${parts.join('\n\n')}`;
  }

  if (q.includes('contact') || q.includes('lead') || q.includes('company') || q.includes('companies')) {
    return `### CRM Database Snapshot (${snap.workspaceName})\n- **Contacts**: ${snap.counts.contacts}\n- **Companies**: ${snap.counts.companies}\n- **Deals**: ${snap.counts.deals} (${snap.dealStats.wonCount} won • ${fmt(snap.dealStats.wonValue)})\n- **Open Activities**: ${snap.counts.openActivities}`;
  }

  if (q.includes('import') || q.includes('excel') || q.includes('csv')) {
    return `To import data:\n1. Click **Import Data** in the top bar (or **Import** on Contacts, Companies, or Deals).\n2. Upload a \`.csv\`, \`.xlsx\`, or \`.xls\` file and click **Import**.`;
  }

  return `Hi! I'm **Aussie**, your Sales CRM assistant for **${snap.workspaceName}**.\n\n**Live Database Snapshot:**\n- **Deals**: ${snap.dealStats.openCount} open (${fmt(snap.dealStats.openValue)}) • ${snap.dealStats.wonCount} won (${fmt(snap.dealStats.wonValue)})\n- **Contacts**: ${snap.counts.contacts} • **Companies**: ${snap.counts.companies}\n- **Open Activities**: ${snap.counts.openActivities} (${snap.counts.overdueActivities} overdue, ${snap.counts.todayActivities} due today)\n\nAsk me about your **deals**, **won revenue**, **overdue tasks**, or search for any **contact, company, or deal name**!`;
}

export async function chatWithAussie(req: Request, res: Response): Promise<void> {
  try {
    const message = String(req.body?.message || '').trim();
    const history: ChatTurn[] = Array.isArray(req.body?.history) ? req.body.history.slice(-4) : [];

    if (!message || message.length > 1000) {
      res.status(400).json({ error: 'Message is required and must be under 1000 characters' });
      return;
    }

    const searchTerm = extractSearchTerm(message);
    const likePattern = searchTerm ? `%${searchTerm}%` : null;

    const [wsRes, countsRes, dealStatsRes, recentDealsRes, openActsRes, matchedDealsRes, matchedContactsRes, matchedCompaniesRes] =
      await Promise.all([
        query(`SELECT name, currency, timezone FROM workspaces WHERE id = $1`, [req.workspaceId]),
        query(
          `SELECT
             (SELECT COUNT(*)::int FROM contacts WHERE workspace_id = $1) AS contacts,
             (SELECT COUNT(*)::int FROM companies WHERE workspace_id = $1) AS companies,
             (SELECT COUNT(*)::int FROM deals WHERE workspace_id = $1) AS deals,
             (SELECT COUNT(*)::int FROM activities WHERE workspace_id = $1 AND status <> 'completed') AS open_activities,
             (SELECT COUNT(*)::int FROM activities WHERE workspace_id = $1 AND status <> 'completed' AND due_at < DATE_TRUNC('day', NOW())) AS overdue_activities,
             (SELECT COUNT(*)::int FROM activities WHERE workspace_id = $1 AND status <> 'completed' AND due_at >= DATE_TRUNC('day', NOW()) AND due_at < DATE_TRUNC('day', NOW()) + INTERVAL '1 day') AS today_activities`,
          [req.workspaceId]
        ),
        query(
          `SELECT
             COUNT(*) FILTER (WHERE stage_id NOT IN ('won', 'lost') AND closed_at IS NULL)::int AS open_count,
             COALESCE(SUM(amount) FILTER (WHERE stage_id NOT IN ('won', 'lost') AND closed_at IS NULL), 0)::numeric AS open_value,
             COUNT(*) FILTER (WHERE stage_id = 'won')::int AS won_count,
             COALESCE(SUM(amount) FILTER (WHERE stage_id = 'won'), 0)::numeric AS won_value,
             COUNT(*) FILTER (WHERE stage_id = 'lost')::int AS lost_count
           FROM deals
           WHERE workspace_id = $1`,
          [req.workspaceId]
        ),
        query(
          `SELECT d.name, d.amount, d.stage_id, d.expected_close, d.closed_at, co.name AS company_name
           FROM deals d
           LEFT JOIN companies co ON co.id = d.company_id
           WHERE d.workspace_id = $1
           ORDER BY d.updated_at DESC NULLS LAST, d.created_at DESC
           LIMIT 10`,
          [req.workspaceId]
        ),
        query(
          `SELECT subject, type, priority, due_at, status
           FROM activities
           WHERE workspace_id = $1 AND status <> 'completed'
           ORDER BY due_at ASC NULLS LAST
           LIMIT 10`,
          [req.workspaceId]
        ),
        likePattern
          ? query(
              `SELECT name, amount, stage_id, expected_close
               FROM deals
               WHERE workspace_id = $1 AND name ILIKE $2
               LIMIT 5`,
              [req.workspaceId, likePattern]
            )
          : Promise.resolve({ rows: [] }),
        likePattern
          ? query(
              `SELECT first_name, last_name, email, phone, lifecycle_stage
               FROM contacts
               WHERE workspace_id = $1 AND (first_name ILIKE $2 OR last_name ILIKE $2 OR email ILIKE $2)
               LIMIT 5`,
              [req.workspaceId, likePattern]
            )
          : Promise.resolve({ rows: [] }),
        likePattern
          ? query(
              `SELECT name, industry, domain, size
               FROM companies
               WHERE workspace_id = $1 AND (name ILIKE $2 OR industry ILIKE $2 OR domain ILIKE $2)
               LIMIT 5`,
              [req.workspaceId, likePattern]
            )
          : Promise.resolve({ rows: [] }),
      ]);

    const ws = wsRes.rows[0] || { name: 'Workspace', currency: 'INR', timezone: 'UTC' };
    const counts = countsRes.rows[0] || {};
    const ds = dealStatsRes.rows[0] || {};

    const snapshot: WorkspaceSnapshot = {
      workspaceName: ws.name,
      currency: ws.currency,
      timezone: ws.timezone,
      counts: {
        contacts: Number(counts.contacts || 0),
        companies: Number(counts.companies || 0),
        deals: Number(counts.deals || 0),
        openActivities: Number(counts.open_activities || 0),
        overdueActivities: Number(counts.overdue_activities || 0),
        todayActivities: Number(counts.today_activities || 0),
      },
      dealStats: {
        openCount: Number(ds.open_count || 0),
        openValue: Number(ds.open_value || 0),
        wonCount: Number(ds.won_count || 0),
        wonValue: Number(ds.won_value || 0),
        lostCount: Number(ds.lost_count || 0),
      },
      recentDeals: recentDealsRes.rows,
      openActivities: openActsRes.rows,
      matchedRecords: {
        deals: matchedDealsRes.rows,
        contacts: matchedContactsRes.rows,
        companies: matchedCompaniesRes.rows,
      },
    };

    if (!config.gemini.apiKey) {
      res.json({
        reply: buildFallbackReply(message, snapshot),
        provider: 'db-assistant',
      });
      return;
    }

    const dbContextText = [
      `Workspace: ${snapshot.workspaceName} (${snapshot.currency}, ${snapshot.timezone})`,
      `Counts: ${snapshot.counts.contacts} contacts, ${snapshot.counts.companies} companies, ${snapshot.counts.deals} total deals, ${snapshot.counts.openActivities} open activities (${snapshot.counts.overdueActivities} overdue, ${snapshot.counts.todayActivities} due today).`,
      `Deal Totals: ${snapshot.dealStats.openCount} open (${formatMoney(snapshot.dealStats.openValue, snapshot.currency)}), ${snapshot.dealStats.wonCount} won (${formatMoney(snapshot.dealStats.wonValue, snapshot.currency)}), ${snapshot.dealStats.lostCount} lost.`,
      `Recent Deals: ${JSON.stringify(snapshot.recentDeals)}`,
      `Open Activities: ${JSON.stringify(snapshot.openActivities)}`,
      searchTerm ? `Keyword Matches for "${searchTerm}": ${JSON.stringify(snapshot.matchedRecords)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const contents = [
      ...history
        .filter((h) => h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string' && h.text.trim())
        .map((h) => ({
          role: h.role,
          parts: [{ text: h.text.trim().slice(0, 300) }],
        })),
      {
        role: 'user',
        parts: [{ text: message }],
      },
    ];

    const modelsToTry = Array.from(new Set([config.gemini.model, 'gemini-3.5-flash-lite']));
    let geminiData: any = null;
    let usedModel = config.gemini.model;

    for (const modelName of modelsToTry) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:generateContent`;

      const geminiRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-goog-api-key': config.gemini.apiKey,
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: `${CRM_KNOWLEDGE_BASE}\n\nLIVE WORKSPACE DATABASE:\n${dbContextText}` }],
          },
          contents,
          generationConfig: {
            temperature: 0.25,
            maxOutputTokens: 450,
          },
        }),
      });

      if (geminiRes.ok) {
        geminiData = await geminiRes.json();
        usedModel = modelName;
        break;
      }

      const errText = await geminiRes.text();
      console.error(`[Aussie/Gemini] ${modelName} error:`, geminiRes.status, errText);
      if (geminiRes.status !== 503 && geminiRes.status !== 429) {
        break;
      }
    }

    if (!geminiData) {
      // Graceful fallback using live DB data if Gemini is temporarily busy
      res.json({
        reply: buildFallbackReply(message, snapshot),
        provider: 'db-assistant',
      });
      return;
    }

    const reply =
      geminiData?.candidates?.[0]?.content?.parts
        ?.map((p: any) => p?.text || '')
        .join('')
        .trim() || buildFallbackReply(message, snapshot);

    res.json({ reply, provider: 'gemini', model: usedModel });
  } catch (err) {
    console.error('[Aussie] Chat error:', err);
    res.status(500).json({ error: 'Failed to process AI assistant request' });
  }
}
