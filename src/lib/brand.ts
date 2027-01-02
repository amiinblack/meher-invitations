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

export interface ContactPhone {
  /** E.164, e.g. +252612679357 — for tel: and JSON-LD. */
  e164: string;
  /** Digits only — for wa.me links. */
  digits: string;
  /** Human display, e.g. +252 61 267 9357. */
  display: string;
}

function parseContactPhone(raw: string): ContactPhone | null {
  const compact = raw.replace(/[\s()-]/g, "");
  if (!/^\+[1-9]\d{7,14}$/.test(compact)) return null;
  const digits = compact.slice(1);
  // Somali numbers display as +252 XX XXX XXXX whatever the input spacing.
  const display = /^252\d{9}$/.test(digits)
    ? `+252 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
    : raw.trim();
  return { e164: compact, digits, display };
}

/**
 * Contact phones (§10.7): the two user-confirmed Casuumad numbers,
 * published as the code default so they appear on deploy with no
 * env setup. Every consumer (footer, contact/CTA bands, tel:/wa.me
 * links, JSON-LD telephone/contactPoint, llms.txt) renders the
 * whole list. BOTH defaults always show — nothing may collapse or
 * hide them. NEXT_PUBLIC_CONTACT_PHONE may only ADD further
 * confirmed numbers (comma-separated E.164): valid extras are
 * merged after the defaults, duplicates dropped, and an unset or
 * invalid env value simply leaves the two defaults standing.
 */
const DEFAULT_CONTACT_PHONES = ["+252 61 267 9357", "+252 61 201 8955"] as const;

const ENV_CONTACT_PHONES = (process.env.NEXT_PUBLIC_CONTACT_PHONE || "")
  .split(",")
  .map((raw) => parseContactPhone(raw.trim()))
  .filter((phone): phone is ContactPhone => phone !== null);

export const CONTACT_PHONES: readonly string[] = [
  ...DEFAULT_CONTACT_PHONES,
  ...ENV_CONTACT_PHONES.filter(
    (phone) =>
      !DEFAULT_CONTACT_PHONES.some(
        (fallback) => parseContactPhone(fallback)?.digits === phone.digits
      )
  ).map((phone) => phone.display),
];

/** First published number (back-compat single-value access). */
export const CONTACT_PHONE = CONTACT_PHONES[0] ?? "";

/** All published contact numbers, in list order, duplicates dropped. */
export function contactPhones(): ContactPhone[] {
  const seen = new Set<string>();
  return CONTACT_PHONES.map(parseContactPhone).filter(
    (p): p is ContactPhone => {
      if (p === null || seen.has(p.digits)) return false;
      seen.add(p.digits);
      return true;
    }
  );
}

export function contactPhone(): ContactPhone | null {
  return contactPhones()[0] ?? null;
}
