import type { NextRequest } from "next/server";

/**
 * Basic in-memory rate limit for public endpoints (uploads, orders).
 * Per server instance — enough to stop casual storage spam without a
 * schema change. Limits are deliberately generous so a wedding hall
 * full of guests behind one shared connection is never blocked.
 */

const hits = new Map<string, number[]>();
const MAX_KEYS = 5000;

export function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for") || "";
  const first = forwarded.split(",")[0]?.trim();
  return first || req.headers.get("x-real-ip") || "unknown";
}

/** True when this key may proceed; records the hit when allowed. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  let list = (hits.get(key) || []).filter((t) => t > cutoff);
  if (list.length >= limit) {
    hits.set(key, list);
    return false;
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > MAX_KEYS) {
    // Drop expired/oldest keys so the map cannot grow without bound.
    for (const [k, v] of Array.from(hits.entries())) {
      if (hits.size <= MAX_KEYS) break;
      if (k === key) continue;
      if (!v.length || v[v.length - 1] <= cutoff) hits.delete(k);
    }
    while (hits.size > MAX_KEYS) {
      const oldest = hits.keys().next().value as string;
      if (oldest === key) break;
      hits.delete(oldest);
    }
  }
  return true;
}

/** True when this key is already at its limit (records nothing). */
export function rateLimitExceeded(key: string, limit: number, windowMs: number): boolean {
  const cutoff = Date.now() - windowMs;
  return (hits.get(key) || []).filter((t) => t > cutoff).length >= limit;
}

/** Record one hit for this key (e.g. a failed invite-token lookup). */
export function recordRateHit(key: string, windowMs: number): void {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => t > now - windowMs);
  list.push(now);
  hits.set(key, list);
}

export const RATE_LIMIT_ERROR = "Too many tries just now. Please wait a little and try again.";
