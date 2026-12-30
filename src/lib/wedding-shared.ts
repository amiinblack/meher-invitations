/**
 * Shared wedding facts used by public pages, Admin, Door, Payments and the
 * weddings API — one definition so photos/dates can never drift or swap.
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

/** The four house weddings — always shown, exactly once each, future dates. */
export const PERMANENT_WEDDINGS: WeddingLike[] = [
  { id: "nafisa-sultan", groom_name: "Sultan", bride_name: "Nafisa", starts_at: "2027-08-14T16:00:00+03:00", venue: "Safaari Grand Wedding Hall", location_text: "Maka Al-Mukarama Road, Mogadishu", design_style: "maroon", design_photo_url: "/designs/design-1-nafisa-sultan.webp", route_explanation: "Safaari Grand Wedding Hall is on Maka Al-Mukarama Road in central Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { id: "hodan-ahmed", groom_name: "Ahmed", bride_name: "Hodan", starts_at: "2027-08-22T16:00:00+03:00", venue: "Jazeera Palace Hotel", location_text: "Airport Road, Mogadishu", design_style: "ivory-gold", design_photo_url: "/designs/design-2-hodan-ahmed.webp", route_explanation: "Jazeera Palace Hotel is on Airport Road, Mogadishu, near Aden Adde International Airport. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { id: "fadumo-yusuf", groom_name: "Yusuf", bride_name: "Fadumo", starts_at: "2027-09-04T16:00:00+03:00", venue: "Decale Hotel", location_text: "Airport Road, Mogadishu", design_style: "blush-rose", design_photo_url: "/designs/design-3-fadumo-yusuf.webp", route_explanation: "Decale Hotel is on Airport Road in Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { id: "amina-khalid", groom_name: "Khalid", bride_name: "Amina", starts_at: "2027-09-12T16:00:00+03:00", venue: "SYL Hotel", location_text: "Airport Road, Mogadishu", design_style: "midnight", design_photo_url: "/designs/design-4-amina-khalid.webp", route_explanation: "SYL Hotel is on Airport Road in Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
];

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

function normVenue(v: unknown): string {
  return String(v ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Explicit house-seed identity (code-only marker, no schema column yet):
 * a row is one of the four house weddings ONLY when couple names, venue,
 * start instant AND design-photo path all exactly match the seed.
 * A real wedding that merely shares the couple names — different date,
 * venue or photo — is a different wedding: never grouped with, repaired
 * over, or de-duplicated into the house wedding.
 */
export function permanentFor(w: WeddingLike): WeddingLike | undefined {
  if (!w) return undefined;
  const t = safeTime(w.starts_at);
  if (t === null) return undefined;
  return PERMANENT_WEDDINGS.find((seed) =>
    coupleKey(seed) === coupleKey(w) &&
    normVenue(seed.venue) === normVenue(w.venue) &&
    safeTime(seed.starts_at) === t &&
    photoPath(seed.design_photo_url) !== "" &&
    photoPath(seed.design_photo_url) === photoPath(w.design_photo_url)
  );
}

export function isPermanentCouple(w: WeddingLike): boolean {
  return !!permanentFor(w);
}

/** Stable house-seed key, or null when this is not an exact house seed. */
export function houseKey(w: WeddingLike): string | null {
  const seed = permanentFor(w);
  return seed ? `house|${seed.id}` : null;
}

/**
 * This wedding's own photo. A house wedding with no photo in the database
 * falls back to THAT couple's design — never another couple's photo.
 * Returns null for other weddings with no photo (caller shows artwork).
 */
export function weddingPhoto(w: WeddingLike | null | undefined): string | null {
  if (!w) return null;
  if (w.design_photo_url) return w.design_photo_url;
  if (w.couple_photo_url) return w.couple_photo_url;
  return permanentFor(w)?.design_photo_url ?? null;
}

/**
 * This wedding's own exact couple photo, shown as the second inset photo
 * INSIDE the invitation photo (spec §6.1). Their uploaded couple photo
 * first; for the permanent four, their own design photo until Admin uploads
 * one — never another couple's. Any other wedding with no couple photo
 * returns null: no inset, no empty frame.
 */
export function couplePhoto(w: WeddingLike | null | undefined): string | null {
  if (!w) return null;
  // Each wedding's OWN photo inside its invitation: uploaded couple photo
  // first, then that wedding's design photo (which is the couple's photo
  // they brought), then the permanent couple's own design. Never another
  // couple's. (30 Dec live bug: design-only weddings got no inset at all.)
  if (w.couple_photo_url) return w.couple_photo_url;
  if (w.design_photo_url) return w.design_photo_url;
  return permanentFor(w)?.design_photo_url ?? null;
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
  return new Date(t).toLocaleString("en-GB", opts ?? {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
    hour: "numeric", minute: "2-digit",
  });
}

export function daysToGo(iso: unknown, now: number): number | null {
  const t = safeTime(iso);
  if (t === null) return null;
  return Math.max(0, Math.ceil((t - now) / 864e5));
}

function sortByStart<T extends WeddingLike>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const ta = safeTime(a.starts_at), tb = safeTime(b.starts_at);
    if (ta === null && tb === null) return 0;
    if (ta === null) return 1; // invalid dates last, never NaN ordering
    if (tb === null) return -1;
    return ta - tb;
  });
}

/**
 * Identity of one wedding across duplicate database rows. ONLY exact
 * house-seed duplicates group together (see permanentFor). Every real
 * wedding is its own group keyed by its row id — a real wedding that
 * differs in date, venue or photo (or even an identical-looking second
 * order) is never grouped with another wedding, so guests, door and
 * money can never cross between weddings.
 */
export function weddingGroupKey(w: WeddingLike): string {
  const house = houseKey(w);
  if (house) return house;
  if (w.id) return `wedding|${w.id}`;
  // Display-only object with no row id yet: key on its full identity so
  // two different weddings still never collapse into one.
  return `wedding|noid|${coupleKey(w)}|${safeTime(w.starts_at) ?? "nodate"}|${normVenue(w.venue)}|${photoPath(w.design_photo_url)}`;
}

/**
 * De-duplicate wedding rows (see weddingGroupKey). The kept row carries
 * `invitation_count` summed across ALL duplicate rows and `duplicate_ids`
 * listing every row id in the group — invitations exist under duplicate
 * house-seed rows too, and Admin must find them where they were made,
 * never lose them behind de-duplication. Only exact house-seed
 * duplicates collapse; every real wedding stays its own row.
 */
export function dedupeWeddings<T extends WeddingLike>(rows: T[]): T[] {
  const ordered = [...rows].sort((a, b) => {
    const ta = safeTime(a.created_at) ?? safeTime(a.starts_at) ?? 0;
    const tb = safeTime(b.created_at) ?? safeTime(b.starts_at) ?? 0;
    return ta - tb;
  });
  const seen = new Map<string, { at: number; ids: string[]; total: number; keptCount: number }>();
  const out: T[] = [];
  for (const w of ordered) {
    const k = weddingGroupKey(w);
    const row = w.design_photo_url || w.couple_photo_url ? w : { ...w, design_photo_url: weddingPhoto(w) };
    const count = Number((w as any).invitation_count || 0);
    const priorIds = Array.isArray((w as any).duplicate_ids) ? (w as any).duplicate_ids.map(String) : [];
    const group = seen.get(k);
    if (group === undefined) {
      const ids = Array.from(new Set([...(w.id ? [String(w.id)] : []), ...priorIds]));
      seen.set(k, { at: out.length, ids, total: count, keptCount: count });
      out.push({ ...row, invitation_count: count, duplicate_ids: ids } as T);
    } else {
      group.total += count;
      for (const id of [...(w.id ? [String(w.id)] : []), ...priorIds]) {
        if (!group.ids.includes(id)) group.ids.push(id);
      }
      if (count > group.keptCount) {
        // Duplicate rows: the one holding the most invitations wins as the
        // visible row, but the count stays the group total and every row
        // id stays reachable via duplicate_ids.
        group.keptCount = count;
        out[group.at] = row;
      }
      out[group.at] = { ...out[group.at], invitation_count: group.total, duplicate_ids: [...group.ids] } as T;
    }
  }
  return sortByStart(out);
}

/**
 * Database weddings merged with the four house weddings, each exactly
 * once. A house wedding counts as present only when an exact house-seed
 * row is in the database — a real same-name wedding never hides it.
 */
export function mergeWeddings<T extends WeddingLike>(dbRows: T[]): (T | WeddingLike)[] {
  const db = dedupeWeddings(dbRows);
  const present = new Set(db.map((w) => houseKey(w)).filter(Boolean));
  const missing = PERMANENT_WEDDINGS.filter((p) => !present.has(houseKey(p)));
  return sortByStart([...db, ...missing]);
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
