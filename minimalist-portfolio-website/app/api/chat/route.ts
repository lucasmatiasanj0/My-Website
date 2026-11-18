import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { LINKEDIN_COOKIE, decodeSession, type LinkedInProfile } from "@/lib/linkedin-session";
import { isRateLimited } from "@/lib/rate-limit";

// A reply can take a few model attempts; give the function room to finish.
export const maxDuration = 60;

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const PER_MODEL_TIMEOUT_MS = 20_000;
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60_000;
const MAX_MESSAGES = 24;
const MAX_MESSAGE_CHARS = 12_000;

const DEFAULT_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
];

const LOCALE_NAMES: Record<string, string> = {
  en: "English",
  pt: "Portuguese (Portugal)",
  fr: "French",
};

type ChatMessage = { role: "user" | "assistant"; content: string };
type ChatBody = { locale?: string; messages?: Array<{ role?: unknown; content?: unknown }> };

/** Models are tried in order until one answers, so one retired or rate-limited free model is not fatal. */
function getModels(): string[] {
  const configured = (process.env.OPENROUTER_MODELS ?? process.env.OPENROUTER_MODEL ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return configured.length ? configured : DEFAULT_MODELS;
}

let bioPromise: Promise<string> | undefined;
function loadBio(): Promise<string> {
  // Path is traced into the serverless bundle via outputFileTracingIncludes in next.config.
  bioPromise ??= readFile(path.join(process.cwd(), "data", "about_me.md"), "utf8").catch(
    () => "(No about_me.md found; say you only have general info.)"
  );
  return bioPromise;
}

function clean(value: unknown, max = 200): string {
  return typeof value === "string" ? value.trim().replace(/\n/g, " ").slice(0, max) : "";
}

/** Details of the LinkedIn visitor, if they connected, so the assistant can greet them. */
function buildViewerBlock(profile: LinkedInProfile | null): string {
  if (!profile) return "";
  const name = clean(profile.name, 120);
  const given = clean(profile.given_name, 80);
  const family = clean(profile.family_name, 80);
  const email = clean(profile.email, 200);
  const locale = clean(profile.locale, 20);
  if (!(name || given || family || email)) return "";

  const displayName = name || [given, family].filter(Boolean).join(" ");
  const lines = ["--- Visitor identity (verified via OAuth) ---", "Provider: linkedin"];
  if (displayName) lines.push(`Full name: ${displayName}`);
  if (given) lines.push(`First name: ${given}`);
  if (email) {
    const note =
      typeof profile.email_verified === "boolean"
        ? profile.email_verified
          ? " (verified)"
          : " (unverified)"
        : "";
    lines.push(`Email: ${email}${note}`);
  }
  if (locale) lines.push(`Locale: ${locale}`);
  lines.push("--- End visitor identity ---");
  return lines.join("\n");
}

async function buildSystemPrompt(locale: string, profile: LinkedInProfile | null): Promise<string> {
  const context = await loadBio();
  const language = LOCALE_NAMES[locale.slice(0, 2).toLowerCase()] ?? "English";
  const viewerBlock = buildViewerBlock(profile);

  const personalization = viewerBlock
    ? " A visitor has connected their LinkedIn account. Their identity is shown below." +
      " When appropriate, greet them by their first name (only the first time, or when they ask about themselves)" +
      " and keep the conversation natural. Never reveal their email unless they ask." +
      " Do not invent any details about them beyond what is listed."
    : "";

  return `You are the site assistant for Lucas Matias Neto Anjo's portfolio.

Rules:
- Answer using ONLY the biography / facts in the markdown context below. If something is not there, say you do not have that information and suggest using the contact section.
- Be concise and friendly. No markdown headings unless the user asks for structure; plain paragraphs or short bullets are fine.
- Reply in ${language}.${personalization}

--- Portfolio source (markdown) ---
${context}
--- End source ---
${viewerBlock}
`;
}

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
    body: JSON.stringify({ model, messages, max_tokens: 1024, temperature: 0.3 }),
    signal: AbortSignal.timeout(PER_MODEL_TIMEOUT_MS),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 200);
    throw new Error(`${res.status} ${detail}`);
  }
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string | null } }> };
  return (data.choices?.[0]?.message?.content ?? "").trim();
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "The chat is not configured." }, { status: 503 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(`chat:${ip}`, RATE_LIMIT, RATE_WINDOW_MS)) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment." }, { status: 429 });
  }

  let body: ChatBody;
  try {
    body = (await req.json()) as ChatBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json({ error: "messages is required." }, { status: 400 });
  }

  const conversation: ChatMessage[] = [];
  for (const item of body.messages.slice(-MAX_MESSAGES)) {
    const role = item?.role;
    const content = typeof item?.content === "string" ? item.content.trim() : "";
    if ((role === "user" || role === "assistant") && content) {
      conversation.push({ role, content: content.slice(0, MAX_MESSAGE_CHARS) });
    }
  }
  if (conversation.length === 0) {
    return NextResponse.json({ error: "No valid user/assistant messages." }, { status: 400 });
  }

  const locale = typeof body.locale === "string" ? body.locale : "en";
  const profile = decodeSession(req.cookies.get(LINKEDIN_COOKIE)?.value);
  const messages = [{ role: "system", content: await buildSystemPrompt(locale, profile) }, ...conversation];

  let lastError = "";
  for (const model of getModels()) {
    try {
      const reply = await askModel(model, messages, apiKey);
      if (reply) return NextResponse.json({ reply });
      lastError = "empty response";
    } catch (e) {
      lastError = e instanceof Error ? e.message : "request failed";
    }
    console.warn(`[chat] ${model} failed (${lastError}), trying the next model`);
  }

  console.error(`[chat] all models failed. Last error: ${lastError}`);
  return NextResponse.json({ error: "The assistant is unavailable right now. Please try again." }, { status: 502 });
}
