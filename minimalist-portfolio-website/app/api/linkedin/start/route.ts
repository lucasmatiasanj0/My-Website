import { NextRequest, NextResponse } from "next/server";
import {
  LINKEDIN_STATE_COOKIE,
  makeRandomState,
  stateCookieOptions,
} from "@/lib/linkedin-session";

export async function GET(_req: NextRequest) {
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const redirectUri = process.env.LINKEDIN_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return new NextResponse(
      "LinkedIn OAuth is not configured. Set LINKEDIN_CLIENT_ID and LINKEDIN_REDIRECT_URI.",
      { status: 503 }
    );
  }

  const state = makeRandomState();

  const authUrl = new URL("https://www.linkedin.com/oauth/v2/authorization");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", "openid profile email");
  authUrl.searchParams.set("state", state);

  const res = NextResponse.redirect(authUrl.toString(), { status: 302 });
  res.cookies.set(LINKEDIN_STATE_COOKIE, state, stateCookieOptions);
  return res;
}
