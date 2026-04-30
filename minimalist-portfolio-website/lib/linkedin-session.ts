import crypto from "node:crypto";

export type LinkedInProfile = {
  sub: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  email_verified?: boolean;
  picture?: string;
  locale?: string;
  connectedAt: number;
};

export const LINKEDIN_COOKIE = "li_session";
export const LINKEDIN_STATE_COOKIE = "li_oauth_state";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function getSecret(): string {
  const secret = process.env.LINKEDIN_COOKIE_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "LINKEDIN_COOKIE_SECRET is missing or too short (min 16 chars)."
    );
  }
  return secret;
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=+$/, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function fromB64url(input: string): Buffer {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - (input.length % 4));
  return Buffer.from(input.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64");
}

function sign(payload: string): string {
  return b64url(
    crypto.createHmac("sha256", getSecret()).update(payload).digest()
  );
}

export function encodeSession(profile: LinkedInProfile): string {
  const payload = b64url(JSON.stringify(profile));
  const signature = sign(payload);
  return `${payload}.${signature}`;
}

export function decodeSession(value: string | undefined | null): LinkedInProfile | null {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;

  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(fromB64url(payload).toString("utf8")) as LinkedInProfile;
    if (!parsed?.sub) return null;
    if (
      typeof parsed.connectedAt === "number" &&
      Date.now() - parsed.connectedAt > SESSION_TTL_SECONDS * 1000
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function makeRandomState(): string {
  return b64url(crypto.randomBytes(24));
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
};

export const stateCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 10,
};

export function publicProfile(profile: LinkedInProfile) {
  return {
    sub: profile.sub,
    name: profile.name ?? null,
    givenName: profile.given_name ?? null,
    familyName: profile.family_name ?? null,
    email: profile.email ?? null,
    emailVerified: profile.email_verified ?? null,
    picture: profile.picture ?? null,
    locale: profile.locale ?? null,
    connectedAt: profile.connectedAt,
  };
}
