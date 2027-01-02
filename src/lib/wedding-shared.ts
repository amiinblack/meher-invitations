/**
 * Client-safe wedding helpers ONLY (spec §9.8/C5): types, formatting,
 * photo pickers, de-duplication by row id, Mogadishu time conversion.
 * The four permanent weddings themselves live server-only in
 * ./wedding-seed — names/venues/dates must never ship in the client
 * bundle or public HTML. Admin screens receive them from the gated
 * GET /api/weddings like every other wedding.
 */

export type WeddingLike = {
  id?: string;
  groom_name?: string | null;
  bride_name?: string | null;
  starts_at?: string | null;
  created_at?: string | null;
  venue?: string | null;
  location_text?: string | null;
  design_style?: string | null;
  design_photo_url?: string | null;
  couple_photo_url?: string | null;
  route_explanation?: string | null;
  [key: string]: unknown;
};

/**
 * Strict Somali mobile: +252 6x/7x/9x xxxxxxx (9 digits after 252).
 * Returns normalized or null. Client-safe single source: the server
 * (utils.ts) re-exports this, and the guest page uses it to check a
 * fresh stored phone against the phone actually submitted.
 */
export function normalizeSomaliPhone(input: string): string | null {
  const digits = String(input || "").replace(/[^\d]/g, "");
  let local = "";
  if (digits.startsWith("252") && digits.length === 12) local = digits.slice(3);
  else if (digits.startsWith("0") && digits.length === 10) local = digits.slice(1);
  else if (digits.length === 9) local = digits;
  else return null;
  if (!/^[679]\d{8}$/.test(local)) return null;
  return "+252" + local;
}

export function normName(v: unknown): string {
  return String(v ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

/** Couple identity only — no date, so a date edit can never duplicate a couple. */
export function coupleKey(w: WeddingLike): string {
  return `${normName(w.groom_name)}&${normName(w.bride_name)}`;
}

/** Pathname of a photo reference, ignoring any origin/query. */
export function photoPath(v: unknown): string {
  const raw = String(v ?? "").trim();
  if (!raw) return "";
  try { return new URL(raw).pathname; } catch { return raw.split(/[?#]/)[0]; }
}

export function normVenue(v: unknown): string {
  return String(v ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * The ONE main invitation photo for a wedding (spec §13.2), resolved
 * the same way on every surface: design photo first, then the groom &
 * bride (couple) photo, then null (fallback panel). Both set = design
 * photo only; the stored couple photo is never a second layer and is
 * never deleted or cleared. The server rewrites legacy house-design
 * paths and fills the house fallback before data reaches the client,
 * so no seed data is needed here.
 */
export function mainInvitationPhoto(w: WeddingLike | null | undefined): string | null {
  if (!w) return null;
  if (w.design_photo_url) return w.design_photo_url;
  if (w.couple_photo_url) return w.couple_photo_url;
  return null;
}

/** Milliseconds for a date string, or null when missing/invalid. Never NaN. */
export function safeTime(iso: unknown): number | null {
  if (!iso) return null;
  const t = new Date(String(iso)).getTime();
  return Number.isFinite(t) ? t : null;
}

export function fmtDateSafe(iso: unknown, opts?: Intl.DateTimeFormatOptions): string {
  const t = safeTime(iso);
  if (t === null) return "Date to be announced";
  return new Date(t).toLocaleString("en-GB", {
    timeZone: "Africa/Mogadishu",
    ...(opts ?? {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
      hour: "numeric", minute: "2-digit",
    }),
  });
}

/**
 * The one small date · venue line inside the invitation strip and the
 * composite photo (spec §13.3/§13.6), always Mogadishu time:
 * "12 September 2027, 4:00 pm · Safaari Grand Wedding Hall".
 * Venue missing -> date only, no trailing dot. Date missing/invalid
 * -> "Date to be announced" plus the venue when present.
 */
export function invitationDateVenueLine(startsAt: unknown, venue: unknown): string {
  const place = String(venue ?? "").trim();
  const t = safeTime(startsAt);
  if (t === null) return place ? `Date to be announced · ${place}` : "Date to be announced";
  const d = new Date(t);
  const day = d.toLocaleDateString("en-GB", {
    timeZone: "Africa/Mogadishu", day: "numeric", month: "long", year: "numeric",
  });
  const time = d.toLocaleTimeString("en-US", {
    timeZone: "Africa/Mogadishu", hour: "numeric", minute: "2-digit", hour12: true,
  }).toLowerCase();
  const date = `${day}, ${time}`;
  return place ? `${date} · ${place}` : date;
}

export function daysToGo(iso: unknown, now: number): number | null {
  const t = safeTime(iso);
  if (t === null) return null;
  return Math.max(0, Math.ceil((t - now) / 864e5));
}

export function sortByStart<T extends WeddingLike>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const ta = safeTime(a.starts_at), tb = safeTime(b.starts_at);
    if (ta === null && tb === null) return 0;
    if (ta === null) return 1; // invalid dates last, never NaN ordering
    if (tb === null) return -1;
    return ta - tb;
  });
}

/**
 * Client de-duplication by ROW ID only. House-seed duplicate grouping
 * (exact seed match, summed invitation counts, duplicate_ids) happens
 * on the server in ./wedding-seed before the gated API responds, so
 * the client never needs the seed list to collapse duplicates.
 */
export function dedupeWeddings<T extends WeddingLike>(rows: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const w of rows) {
    const id = w.id ? String(w.id) : "";
    if (id && seen.has(id)) continue;
    if (id) seen.add(id);
    out.push(w);
  }
  return sortByStart(out);
}

/* ---- Africa/Mogadishu wall-clock <-> instant (UTC+3, no DST) ---- */

const MOGADISHU_OFFSET_MS = 3 * 60 * 60 * 1000;

/**
 * Instant -> value for <input type="datetime-local"> showing the
 * Mogadishu wall-clock time. Feeding raw UTC digits to datetime-local
 * shifted the wedding 3 hours earlier on every admin edit.
 */
export function mogadishuInputValue(iso: unknown): string {
  const t = safeTime(iso);
  if (t === null) return "";
  return new Date(t + MOGADISHU_OFFSET_MS).toISOString().slice(0, 16);
}

/**
 * datetime-local value (typed as Mogadishu wall-clock time) -> ISO
 * instant. Exact inverse of mogadishuInputValue, whatever timezone the
 * admin's browser is in. Returns null for empty/invalid input.
 */
export function mogadishuInputToIso(value: unknown): string | null {
  const m = String(value ?? "").trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, sec] = m;
  const t = Date.UTC(+y, +mo - 1, +d, +h, +mi, +(sec || 0)) - MOGADISHU_OFFSET_MS;
  // Reject overflowed fields (e.g. month 13 rolling into next year).
  const back = new Date(t + MOGADISHU_OFFSET_MS);
  if (
    back.getUTCFullYear() !== +y || back.getUTCMonth() !== +mo - 1 ||
    back.getUTCDate() !== +d || back.getUTCHours() !== +h ||
    back.getUTCMinutes() !== +mi
  ) return null;
  return new Date(t).toISOString();
}
