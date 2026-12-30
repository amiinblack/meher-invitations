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

export function permanentFor(w: WeddingLike): WeddingLike | undefined {
  const k = coupleKey(w);
  return PERMANENT_WEDDINGS.find((p) => coupleKey(p) === k);
}

export function isPermanentCouple(w: WeddingLike): boolean {
  return !!permanentFor(w);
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
 * Identity of one wedding across duplicate database rows. House couples
 * group by couple names ONLY (any date); other weddings by couple + start
 * time. Every duplicate row of the same wedding shares this key, so
 * invitations made under ANY of its rows belong to the same list.
 */
export function weddingGroupKey(w: WeddingLike): string {
  return isPermanentCouple(w)
    ? `house|${coupleKey(w)}`
    : `${coupleKey(w)}|${safeTime(w.starts_at) ?? "nodate"}`;
}

/**
 * De-duplicate wedding rows (see weddingGroupKey). The kept row carries
 * `invitation_count` summed across ALL duplicate rows and `duplicate_ids`
 * listing every row id in the group — invitations exist under duplicate
 * rows too, and Admin must find them where they were made, never lose
 * them behind de-duplication. House rows also get their own photo filled.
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

/** Database weddings merged with the four house weddings, each exactly once. */
export function mergeWeddings<T extends WeddingLike>(dbRows: T[]): (T | WeddingLike)[] {
  const db = dedupeWeddings(dbRows);
  const names = new Set(db.map(coupleKey));
  const missing = PERMANENT_WEDDINGS.filter((p) => !names.has(coupleKey(p)));
  return sortByStart([...db, ...missing]);
}
