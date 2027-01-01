/**
 * Brand — the ONE place the site name lives (spec §9.0).
 * Spelling "Casuumad" is pending user confirmation: change SITE_NAME here
 * and every surface follows (nav, footer, titles, metadata, structured
 * data, manifest, error pages, invitation strip). Only the OG image and
 * favicon artwork carry the word as pixels and would need regenerating.
 */
export const SITE_NAME = "Casuumad";
export const SITE_SUBLINE = "Meher Invitation · Sooryo";
export const SITE_TAGLINE = "One invitation. Two scans. A calmer meher day.";

/** Real live origin until the user chooses a Casuumad domain (§9.0/§9.9). */
export const LIVE_ORIGIN = "https://meher-invitations.vercel.app";

/**
 * Canonical origin: NEXT_PUBLIC_SITE_URL when set to a valid https origin,
 * else the live domain. Never a guessed Casuumad domain.
 */
export function siteOrigin(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  try {
    const u = new URL(raw);
    if (u.protocol === "https:" && u.origin === raw) return raw;
  } catch {
    /* fall through to live origin */
  }
  return LIVE_ORIGIN;
}
