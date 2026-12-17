import { NextRequest, NextResponse } from "next/server";
import { CAREER_TABLES, schemaText } from "@/lib/career-data";
import { execute, SqlError } from "@/lib/mini-sql";
import { isRateLimited } from "@/lib/rate-limit";

// A question can take a few model attempts (plus one repair try); give the function room.
export const maxDuration = 60;

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const PER_MODEL_TIMEOUT_MS = 20_000;
const RATE_LIMIT = 15;
const RATE_WINDOW_MS = 60_000;
const MAX_QUESTION_CHARS = 300;

const DEFAULT_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
];

/** Same model list as the chat: tried in order, so one retired or rate-limited free model is not fatal. */
function getModels(): string[] {
  const configured = (process.env.OPENROUTER_MODELS ?? process.env.OPENROUTER_MODEL ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return configured.length ? configured : DEFAULT_MODELS;
}

const SYSTEM_PROMPT = `You translate questions about Lucas Matias Neto Anjo's career into ONE SQL query.

Schema:
${schemaText()}

Rules:
- Output ONLY the SQL, no explanation and no markdown.
- Exactly one SELECT statement. Never write INSERT, UPDATE, DELETE, DROP or anything that changes data.
- Allowed: SELECT [DISTINCT] columns, * or COUNT(*); FROM one table; at most one JOIN ... ON a.x = b.y;
  WHERE with =, !=, <, >, <=, >=, LIKE, NOT LIKE, AND, OR, NOT, parentheses; ORDER BY; LIMIT.
- NOT allowed: GROUP BY, HAVING, subqueries, UNION, functions other than COUNT(*), CASE, date functions.
- Dates are 'YYYY-MM' text. Someone worked somewhere during year Y when start <= 'Y-12' AND "end" >= 'Y-01'.
- "end" is a reserved word: always write it in double quotes.
- stack is a comma-separated list: use LIKE '%React%' to match one technology.
- The question may be in English, Portuguese or French. Questions about "I", "me" or "you" mean Lucas.
- If the question can't be answered from this schema, output exactly: SELECT 'I can only answer questions about Lucas''s jobs, projects, skills and awards' AS note FROM awards LIMIT 1`;

async function askModel(model: string, messages: unknown[], apiKey: string): Promise<string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  if (process.env.OPENROUTER_SITE_URL) headers["HTTP-Referer"] = process.env.OPENROUTER_SITE_URL;
  if (process.env.OPENROUTER_SITE_NAME) headers["X-Title"] = process.env.OPENROUTER_SITE_NAME;

  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ model, messages, max_tokens: 400, temperature: 0 }),
    signal: AbortSignal.timeout(PER_MODEL_TIMEOUT_MS),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 200);
    throw new Error(`${res.status} ${detail}`);
  }
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string | null } }> };
  return (data.choices?.[0]?.message?.content ?? "").trim();
}

/** Pulls the SQL out of a reply, even if the model wrapped it in a code fence. */
function extractSql(reply: string): string {
  const fenced = /```(?:sql)?\s*([\s\S]*?)```/i.exec(reply);
  const text = (fenced ? fenced[1] : reply).trim();
  const start = text.search(/\bSELECT\b/i);
  return (start >= 0 ? text.slice(start) : text).trim();
}

async function generate(messages: unknown[], apiKey: string): Promise<string> {
  let lastError = "";
  for (const model of getModels()) {
    try {
      const reply = await askModel(model, messages, apiKey);
      if (reply) return extractSql(reply);
      lastError = "empty response";
    } catch (e) {
      lastError = e instanceof Error ? e.message : "request failed";
    }
    console.warn(`[sql] ${model} failed (${lastError}), trying the next model`);
  }
  throw new Error(lastError || "all models failed");
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(`sql:${ip}`, RATE_LIMIT, RATE_WINDOW_MS)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let question = "";
  try {
    const body = (await req.json()) as { question?: unknown };
    question = typeof body.question === "string" ? body.question.trim().slice(0, MAX_QUESTION_CHARS) : "";
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!question) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const messages: { role: string; content: string }[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: question },
  ];

  let sql: string;
  try {
    sql = await generate(messages, apiKey);
  } catch (e) {
    console.error(`[sql] generation failed: ${e instanceof Error ? e.message : e}`);
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }

  // Run it. If the query falls outside the supported subset, give the model one chance to fix it.
  try {
    return NextResponse.json({ sql, ...execute(sql, CAREER_TABLES) });
  } catch (e) {
    if (!(e instanceof SqlError)) throw e;
    let repaired = sql;
    try {
      repaired = await generate(
        [
          ...messages,
          { role: "assistant", content: sql },
          { role: "user", content: `That query failed: ${e.message} Rewrite it within the allowed subset. Output only the SQL.` },
        ],
        apiKey,
      );
      return NextResponse.json({ sql: repaired, ...execute(repaired, CAREER_TABLES) });
    } catch (e2) {
      const message = e2 instanceof SqlError ? e2.message : e.message;
      return NextResponse.json({ sql: repaired, error: "invalid_sql", detail: message }, { status: 422 });
    }
  }
}
