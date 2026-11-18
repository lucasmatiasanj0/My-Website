/**
 * Small in-memory rate limiter (fixed window per key).
 *
 * It lives in the server process, so on serverless hosting each warm instance
 * keeps its own counters: good enough to stop a script hammering the chat, but
 * not a hard global cap. Swap the Map for a shared store (e.g. Upstash Redis)
 * if you ever need exact limits across instances.
 */
const hits = new Map<string, { count: number; resetAt: number }>();

export function isRateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();

  // Keep the map from growing without bound.
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }

  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}
