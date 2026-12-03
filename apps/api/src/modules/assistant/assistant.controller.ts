import { Request, Response } from 'express';
import { config } from '../../core/config.js';
import { query } from '../../core/db.js';

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

const CRM_KNOWLEDGE_BASE = `
You are Aussie, the Sales CRM AI assistant. Answer concisely using headings and short bullet points.
Modules:
- Today (/): Due activities (complete/remove), pipeline value, won deals, active deals.
- Pipelines (/deals): Pipeline Board (drag-drop or Advance), Table View, Use a Template, Use & Edit, stage Win %, All/Open/Won/Lost filters.
- Contacts (/contacts): 1-char search, Lifecycle Stage dropdown (Lead, Qualified, Customer, Lost / Inactive).
- Companies (/companies): Accounts list with hover Eye icon quick preview.
- Activities (/activities): Calendar (Month/Week/Day) & Tasks/Events/Calls tabs; High=Red, Medium=Orange, Low=Yellow; Deal Closing targets; Complete/Remove.
- Reports (/reports): Pipeline value, weighted forecast (Amount x Win %), lead chart, Top Deals Closing Soon.
- Import/Clean: Top bar Import Data (.csv/.xlsx/.xls, Skip/Update) & Clean Workspace.
- Settings (/settings): 20 World Currencies, team invites, Update Password.
Rules: Only describe these real features. Never say "Kanban".
`.trim();

const replyCache = new Map<string, { reply: string; model: string; expiresAt: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

function buildFallbackReply(userMessage: string, summary: string): string {
  const q = userMessage.toLowerCase();
  if (q.includes('import') || q.includes('excel') || q.includes('csv')) {
    return `To import data:\n1. Click **Import Data** in the top bar (or **Import** on Contacts, Companies, or Deals).\n2. Select your target entity (**Contacts**, **Companies**, or **Deals**) and upload a \`.csv\`, \`.xlsx\`, or \`.xls\` file.\n3. Choose **Skip duplicates** or **Update existing** and click **Import**.\n\n*(Note: Add \`GEMINI_API_KEY\` in \`apps/api/.env\` to enable full Gemini AI responses for Aussie.)*`;
  }
  if (q.includes('pipeline') || q.includes('deal') || q.includes('stage') || q.includes('template')) {
    return `In **Pipelines** (\`/deals\`):\n- **Drag and drop** deal cards across stages or click **Advance →**.\n- Click **Use a Template** in the left rail to preview or **Use & Edit** templates.\n- Click the **pencil icon** on any pipeline to rename stages, reorder them, or adjust **Win %**.\n\n*(Add \`GEMINI_API_KEY\` in \`apps/api/.env\` for full Gemini AI responses.)*`;
  }
  if (q.includes('activity') || q.includes('activities') || q.includes('calendar') || q.includes('reminder')) {
    return `In **Activities** (\`/activities\`):\n- Switch between **Calendar** (Month/Week/Day) and **Tasks / Events / Calls**.\n- Reminders are color-coded by priority (**High** = Red, **Medium** = Orange, **Low** = Yellow).\n- Mark reminders **Completed (✓)** or **Remove** them to clear them from Today and Notifications.\n\n*(Add \`GEMINI_API_KEY\` in \`apps/api/.env\` for full Gemini AI responses.)*`;
  }
  return `Hi! I'm **Aussie**, your Sales CRM assistant.\n\nCurrent workspace snapshot: ${summary}\n\nTo enable full **Gemini AI** answers, set \`GEMINI_API_KEY\` in \`apps/api/.env\` and restart the API server. In the meantime, ask me about **Pipelines**, **Contacts**, **Companies**, **Activities/Calendar**, **Reports**, **Import Data**, or **Settings**!`;
}

export async function chatWithAussie(req: Request, res: Response): Promise<void> {
  try {
    const message = String(req.body?.message || '').trim();
    const history: ChatTurn[] = Array.isArray(req.body?.history) ? req.body.history.slice(-4) : [];

    if (!message || message.length > 1000) {
      res.status(400).json({ error: 'Message is required and must be under 1000 characters' });
      return;
    }

    // Return cached reply for identical recent queries (saves free-tier tokens)
    const cacheKey = `${req.workspaceId}:${message.toLowerCase()}`;
    const cached = replyCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now() && history.length === 0) {
      res.json({ reply: cached.reply, provider: 'cache', model: cached.model });
      return;
    }

    // Fetch lightweight live workspace context
    const [wsRes, countsRes] = await Promise.all([
      query(`SELECT name, currency, timezone FROM workspaces WHERE id = $1`, [req.workspaceId]),
      query(
        `SELECT
           (SELECT COUNT(*)::int FROM contacts WHERE workspace_id = $1) AS contacts,
           (SELECT COUNT(*)::int FROM companies WHERE workspace_id = $1) AS companies,
           (SELECT COUNT(*)::int FROM deals WHERE workspace_id = $1) AS deals,
           (SELECT COUNT(*)::int FROM activities WHERE workspace_id = $1 AND status <> 'completed') AS open_activities`,
        [req.workspaceId]
      ),
    ]);

    const ws = wsRes.rows[0] || { name: 'Workspace', currency: 'INR', timezone: 'UTC' };
    const counts = countsRes.rows[0] || { contacts: 0, companies: 0, deals: 0, open_activities: 0 };
    const workspaceSummary = `Workspace "${ws.name}" (${ws.currency}, ${ws.timezone}) — ${counts.contacts} contacts, ${counts.companies} companies, ${counts.deals} deals, ${counts.open_activities} open activities.`;

    if (!config.gemini.apiKey) {
      res.json({
        reply: buildFallbackReply(message, workspaceSummary),
        provider: 'fallback',
      });
      return;
    }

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
            parts: [{ text: `${CRM_KNOWLEDGE_BASE}\nContext: ${workspaceSummary}` }],
          },
          contents,
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 350,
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
      res.status(502).json({ error: 'Gemini AI service is temporarily busy. Please try again in a moment.' });
      return;
    }

    const reply =
      geminiData?.candidates?.[0]?.content?.parts
        ?.map((p: any) => p?.text || '')
        .join('')
        .trim() || 'I could not generate a response right now. Please try again.';

    if (history.length === 0 && replyCache.size < 200) {
      replyCache.set(cacheKey, { reply, model: usedModel, expiresAt: Date.now() + CACHE_TTL_MS });
    }

    res.json({ reply, provider: 'gemini', model: usedModel });
  } catch (err) {
    console.error('[Aussie] Chat error:', err);
    res.status(500).json({ error: 'Failed to process AI assistant request' });
  }
}
