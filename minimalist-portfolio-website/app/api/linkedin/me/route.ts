import { NextRequest, NextResponse } from "next/server";
import {
  LINKEDIN_COOKIE,
  decodeSession,
  publicProfile,
} from "@/lib/linkedin-session";

export async function GET(req: NextRequest) {
  const raw = req.cookies.get(LINKEDIN_COOKIE)?.value;
  const profile = decodeSession(raw);
  if (!profile) {
    return NextResponse.json({ connected: false });
  }
  return NextResponse.json({ connected: true, user: publicProfile(profile) });
}
