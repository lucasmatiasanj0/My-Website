import { NextRequest, NextResponse } from "next/server";

// FormSubmit gives each activated address a private ID (CONTACT_FORM_ID) that
// can be used in place of the email, which keeps the address out of requests.
const RECIPIENT =
  process.env.CONTACT_FORM_ID ?? process.env.CONTACT_TO_EMAIL ?? "lucasmatiasanjo@gmail.com";

type ContactBody = {
  name?: string;
  email?: string;
  message?: string;
  /** Honeypot: real visitors never fill this in. */
  website?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  let body: ContactBody;
  try {
    body = (await req.json()) as ContactBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Bots fill the hidden field: pretend success and drop the message.
  if (body.website) return NextResponse.json({ ok: true });

  const name = body.name?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const message = body.message?.trim() ?? "";

  if (!name || !EMAIL_RE.test(email) || !message) {
    return NextResponse.json({ error: "Please fill in every field." }, { status: 400 });
  }
  if (name.length > 120 || email.length > 200 || message.length > 5000) {
    return NextResponse.json({ error: "Message is too long." }, { status: 400 });
  }

  const origin = req.headers.get("origin") ?? req.nextUrl.origin;

  try {
    // FormSubmit relays the message to RECIPIENT. The first submission sends
    // that inbox a one-time activation email that must be confirmed.
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(RECIPIENT)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        // FormSubmit rejects requests that do not look like they come from a site.
        Origin: origin,
        Referer: `${origin}/`,
      },
      body: JSON.stringify({
        name,
        email,
        message,
        _replyto: email,
        _subject: `Portfolio contact from ${name}`,
        _template: "table",
        _captcha: "false",
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { success?: string | boolean; message?: string };
    if (!res.ok || data.success === "false" || data.success === false) {
      return NextResponse.json({ error: data.message ?? "Could not send the message." }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not reach the mail service." }, { status: 502 });
  }
}
