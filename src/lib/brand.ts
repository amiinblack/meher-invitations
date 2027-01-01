/**
 * Brand + canonical origin — the ONE place the site name, canonical
 * domain and contact phone live (spec §9.0 + §10.1/§10.7).
 *
 * Canonical origin is https://casuumad.com NOW (user decision, 1 Jan
 * 2027): every published URL — metadataBase, canonical, OG/Twitter,
 * sitemap, robots, JSON-LD, llms.txt, invite links for copy/WhatsApp/
 * QR/CSV — is built from CANONICAL_ORIGIN, never from the host the
 * visitor happens to be on, so no other host is ever shown or shared.
 * The old host keeps working for already-shared links; redirecting it
 * to casuumad.com is a separate, env-gated step (src/middleware.ts,
 * CANONICAL_HOST_REDIRECT, default OFF — flip steps in
 * LAUNCH-LOCAL-SEO.md). Google OAuth redirectTo deliberately stays on
 * the current origin (AuthProvider) so sign-in works on either host.
 */
export const SITE_NAME = "Casuumad";
export const SITE_SUBLINE = "Meher Invitation · Sooryo";
export const SITE_TAGLINE = "One invitation. Two scans. A calmer meher day.";

/** The one canonical origin. Apex only — never www, never a preview host. */
export const CANONICAL_ORIGIN = "https://casuumad.com";

/** Canonical origin for every published URL (see header note). */
export function siteOrigin(): string {
  return CANONICAL_ORIGIN;
}

/** Absolute canonical URL for a site path, e.g. canonicalUrl("/order"). */
export function canonicalUrl(path = "/"): string {
  return path === "/" ? `${CANONICAL_ORIGIN}/` : `${CANONICAL_ORIGIN}${path}`;
}

/**
 * A guest's personal invitation link, always on the canonical domain —
 * used for copy-link, WhatsApp text/caption, both QR scans (Door =
 * inviteUrl(token), Get paid = inviteUrl(token, "get-paid")), the
 * downloadable invitation photo and the admin CSV export.
 */
export function inviteUrl(token: string, fragment?: string): string {
  const base = `${CANONICAL_ORIGIN}/invite/${encodeURIComponent(token)}`;
  return fragment ? `${base}#${fragment}` : base;
}

/**
 * Contact phone (§10.7): ONE value, provided by the user via
 * NEXT_PUBLIC_CONTACT_PHONE (E.164, e.g. +252…), default EMPTY.
 * Empty or invalid renders nothing phone-like anywhere — no
 * placeholder, example or guessed number may ever show. When set, this
 * single value drives the contact band, footer, tel:/wa.me links,
 * JSON-LD contactPoint and llms.txt.
 */
export const CONTACT_PHONE = (process.env.NEXT_PUBLIC_CONTACT_PHONE || "").trim();

export interface ContactPhone {
  /** E.164, e.g. +252612345678 — for tel: and JSON-LD. */
  e164: string;
  /** Digits only — for wa.me links. */
  digits: string;
  /** Human display, as provided (trimmed). */
  display: string;
}

export function contactPhone(): ContactPhone | null {
  if (!CONTACT_PHONE) return null;
  const compact = CONTACT_PHONE.replace(/[\s()-]/g, "");
  if (!/^\+[1-9]\d{7,14}$/.test(compact)) return null;
  return { e164: compact, digits: compact.slice(1), display: CONTACT_PHONE };
}
