import { NextRequest, NextResponse } from "next/server";
import { LINKEDIN_COOKIE, decodeSession } from "@/lib/linkedin-session";

type ChatBody = {
  locale?: string;
  messages: Array<{ role: string; content: string }>;
};

export async function POST(req: NextRequest) {
  const backend = process.env.CHAT_BACKEND_URL?.replace(/\/$/, "");
  if (!backend) {
    return NextResponse.json(
      { error: "CHAT_BACKEND_URL is not configured on the server." },
      { status: 503 }
    );
  }

  let body: ChatBody;
  try {
    body = (await req.json()) as ChatBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.messages || !Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json({ error: "messages is required." }, { status: 400 });
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const secret = process.env.CHAT_API_SECRET;
  if (secret) {
    headers["X-Chat-Secret"] = secret;
  }
  // Let the backend rate-limit per visitor instead of per proxy.
  const visitorIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (visitorIp) {
    headers["X-Client-IP"] = visitorIp;
  }

  const profile = decodeSession(req.cookies.get(LINKEDIN_COOKIE)?.value);
  const viewer = profile
    ? {
        provider: "linkedin",
        name: profile.name ?? null,
        givenName: profile.given_name ?? null,
        familyName: profile.family_name ?? null,
        email: profile.email ?? null,
        emailVerified: profile.email_verified ?? null,
        locale: profile.locale ?? null,
      }
    : null;

  try {
    const res = await fetch(`${backend}/api/chat/`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        locale: body.locale ?? "en",
        messages: body.messages,
        viewer,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };

    if (!res.ok) {
      return NextResponse.json(
        { error: data.error ?? res.statusText },
        { status: res.status }
      );
    }

    if (!data.reply) {
      return NextResponse.json({ error: "No reply from backend." }, { status: 502 });
    }

    return NextResponse.json({ reply: data.reply });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Fetch failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
