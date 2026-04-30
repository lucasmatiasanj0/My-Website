import { NextRequest, NextResponse } from "next/server";
import {
  LINKEDIN_COOKIE,
  LINKEDIN_STATE_COOKIE,
  encodeSession,
  sessionCookieOptions,
} from "@/lib/linkedin-session";
import type { LinkedInProfile } from "@/lib/linkedin-session";

type TokenResponse = {
  access_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
};

type UserInfoResponse = {
  sub: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  email_verified?: boolean;
  picture?: string;
  locale?: string;
};

function htmlResponse(body: string, status = 200) {
  return new NextResponse(body, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

// Node's built-in fetch (undici) throws an `Error` whose message is just
// "fetch failed" — the actual reason (DNS, TLS, ECONNREFUSED, ...) is on
// `error.cause`. This unwraps it so the popup and server log are useful.
function describeFetchError(e: unknown, label: string): string {
  if (!(e instanceof Error)) return `${label}: unknown error`;
  const cause = (e as { cause?: unknown }).cause;
  let detail = e.message || "fetch failed";
  if (cause instanceof Error) {
    const code = (cause as { code?: string }).code;
    detail = code ? `${cause.message} (${code})` : cause.message;
  } else if (cause && typeof cause === "object") {
    try {
      detail = JSON.stringify(cause);
    } catch {
      /* ignore */
    }
  }
  // Surface in the dev server console so we can see it alongside the 502 line.
  console.error(`[linkedin/callback] ${label} failed:`, e, "cause:", cause);
  return `${label}: ${detail}`;
}

function popupResultPage(opts: {
  ok: boolean;
  message?: string;
}): string {
  const payload = JSON.stringify({
    type: "linkedin-oauth",
    ok: opts.ok,
    message: opts.message ?? null,
  });
  const heading = opts.ok ? "LinkedIn connected" : "Connection failed";
  const detail = opts.ok
    ? "You can close this window."
    : opts.message ?? "Please try again.";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${heading}</title>
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  body { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background:#0b0b0b; color:#fafafa; margin:0; display:grid; place-items:center; min-height:100vh; padding:24px; }
  .card { max-width: 420px; text-align:center; }
  h1 { font-size:18px; margin:0 0 8px; }
  p  { font-size:14px; color:#a1a1aa; margin:0; }
</style>
</head>
<body>
  <div class="card">
    <h1>${heading}</h1>
    <p>${detail}</p>
  </div>
  <script>
    (function () {
      try {
        if (window.opener) {
          window.opener.postMessage(${payload}, window.location.origin);
        }
      } catch (e) { /* noop */ }
      setTimeout(function () { window.close(); }, 400);
    })();
  </script>
</body>
</html>`;
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const errorDescription = url.searchParams.get("error_description");

  const cookieState = req.cookies.get(LINKEDIN_STATE_COOKIE)?.value;
  const clearState = (res: NextResponse) => {
    res.cookies.set(LINKEDIN_STATE_COOKIE, "", {
      ...sessionCookieOptions,
      maxAge: 0,
    });
    return res;
  };

  if (error) {
    return clearState(
      htmlResponse(
        popupResultPage({ ok: false, message: errorDescription ?? error }),
        400
      )
    );
  }

  if (!code || !state || !cookieState || state !== cookieState) {
    return clearState(
      htmlResponse(
        popupResultPage({ ok: false, message: "Invalid OAuth state." }),
        400
      )
    );
  }

  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  const redirectUri = process.env.LINKEDIN_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    return clearState(
      htmlResponse(
        popupResultPage({
          ok: false,
          message: "LinkedIn OAuth env vars are not configured.",
        }),
        503
      )
    );
  }

  let token: TokenResponse;
  try {
    const tokenRes = await fetch(
      "https://www.linkedin.com/oauth/v2/accessToken",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          client_secret: clientSecret,
        }).toString(),
      }
    );
    token = (await tokenRes.json().catch(() => ({}))) as TokenResponse;
    if (!tokenRes.ok || !token.access_token) {
      const message =
        token.error_description ??
        token.error ??
        `Token exchange failed (HTTP ${tokenRes.status}).`;
      console.error("[linkedin/callback] token exchange rejected:", {
        status: tokenRes.status,
        body: token,
      });
      return clearState(
        htmlResponse(popupResultPage({ ok: false, message }), 502)
      );
    }
  } catch (e) {
    return clearState(
      htmlResponse(
        popupResultPage({
          ok: false,
          message: describeFetchError(e, "token exchange"),
        }),
        502
      )
    );
  }

  let userInfo: UserInfoResponse;
  try {
    const infoRes = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    if (!infoRes.ok) {
      const text = await infoRes.text().catch(() => "");
      console.error("[linkedin/callback] userinfo rejected:", {
        status: infoRes.status,
        body: text,
      });
      return clearState(
        htmlResponse(
          popupResultPage({
            ok: false,
            message: `userinfo request failed: ${infoRes.status}`,
          }),
          502
        )
      );
    }
    userInfo = (await infoRes.json()) as UserInfoResponse;
    if (!userInfo?.sub) {
      return clearState(
        htmlResponse(
          popupResultPage({ ok: false, message: "Invalid userinfo payload." }),
          502
        )
      );
    }
  } catch (e) {
    return clearState(
      htmlResponse(
        popupResultPage({
          ok: false,
          message: describeFetchError(e, "userinfo request"),
        }),
        502
      )
    );
  }

  const profile: LinkedInProfile = {
    sub: userInfo.sub,
    name: userInfo.name,
    given_name: userInfo.given_name,
    family_name: userInfo.family_name,
    email: userInfo.email,
    email_verified: userInfo.email_verified,
    picture: userInfo.picture,
    locale: userInfo.locale,
    connectedAt: Date.now(),
  };

  const res = htmlResponse(popupResultPage({ ok: true }));
  res.cookies.set(LINKEDIN_COOKIE, encodeSession(profile), sessionCookieOptions);
  res.cookies.set(LINKEDIN_STATE_COOKIE, "", {
    ...sessionCookieOptions,
    maxAge: 0,
  });
  return res;
}
