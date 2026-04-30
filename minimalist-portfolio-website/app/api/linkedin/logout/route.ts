import { NextResponse } from "next/server";
import { LINKEDIN_COOKIE, sessionCookieOptions } from "@/lib/linkedin-session";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(LINKEDIN_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return res;
}
