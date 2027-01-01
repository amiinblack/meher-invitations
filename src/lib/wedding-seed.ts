/**
 * SERVER-ONLY house-wedding seed + grouping (spec §9.8/C5).
 * Imported only by API routes / server modules — never by a client
 * component — so the permanent weddings' names, venues, dates and
 * routes never ship in the client bundle or public HTML. The gated
 * GET /api/weddings seeds them (insert-only) and returns them to a
 * verified admin like every other wedding.
 */
import {
  coupleKey, normVenue, photoPath, safeTime, sortByStart,
  type WeddingLike,
} from "./wedding-shared";

/** The four house weddings — always there, exactly once each, future dates. */
export const PERMANENT_WEDDINGS: WeddingLike[] = [
  { id: "house-maroon", groom_name: "Sultan", bride_name: "Nafisa", starts_at: "2027-08-14T16:00:00+03:00", venue: "Safaari Grand Wedding Hall", location_text: "Maka Al-Mukarama Road, Mogadishu", design_style: "maroon", design_photo_url: "/designs/design-maroon.webp", route_explanation: "Safaari Grand Wedding Hall is on Maka Al-Mukarama Road in central Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { id: "house-ivory-gold", groom_name: "Ahmed", bride_name: "Hodan", starts_at: "2027-08-22T16:00:00+03:00", venue: "Jazeera Palace Hotel", location_text: "Airport Road, Mogadishu", design_style: "ivory-gold", design_photo_url: "/designs/design-ivory-gold.webp", route_explanation: "Jazeera Palace Hotel is on Airport Road, Mogadishu, near Aden Adde International Airport. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { id: "house-blush-rose", groom_name: "Yusuf", bride_name: "Fadumo", starts_at: "2027-09-04T16:00:00+03:00", venue: "Decale Hotel", location_text: "Airport Road, Mogadishu", design_style: "blush-rose", design_photo_url: "/designs/design-blush-rose.webp", route_explanation: "Decale Hotel is on Airport Road in Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { id: "house-midnight", groom_name: "Khalid", bride_name: "Amina", starts_at: "2027-09-12T16:00:00+03:00", venue: "SYL Hotel", location_text: "Airport Road, Mogadishu", design_style: "midnight", design_photo_url: "/designs/design-midnight.webp", route_explanation: "SYL Hotel is on Airport Road in Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
];

/**
 * Design files were renamed to style names (§9.4/C6: file names carry no
 * couple names). Rows seeded before the rename still store the legacy
 * path: matching and display must treat legacy and new as the same
 * design, or seeding would insert duplicate house weddings and photos
 * would 404. This map is server-only for the same leak reason.
 */
const LEGACY_DESIGN_PATHS: Record<string, string> = {
  "/designs/design-1-nafisa-sultan.webp": "/designs/design-maroon.webp",
  "/designs/design-2-hodan-ahmed.webp": "/designs/design-ivory-gold.webp",
  "/designs/design-3-fadumo-yusuf.webp": "/designs/design-blush-rose.webp",
  "/designs/design-4-amina-khalid.webp": "/designs/design-midnight.webp",
};

/** Rewrite a legacy house-design path to its style-name file; pass others through. */
export function currentDesignPath(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  return LEGACY_DESIGN_PATHS[photoPath(raw)] ?? raw;
}

/** Copy of a wedding row with legacy design/couple photo paths rewritten. */
export function withCurrentPhotoPaths<T extends WeddingLike>(w: T): T {
  if (!w) return w;
  return {
    ...w,
    design_photo_url: currentDesignPath(w.design_photo_url),
    couple_photo_url: currentDesignPath(w.couple_photo_url),
  };
}

function seedPhotoPath(w: WeddingLike): string {
  return currentDesignPath(w.design_photo_url) ?? "";
}

/**
 * Explicit house-seed identity (code-only marker, no schema column yet):
 * a row is one of the four house weddings ONLY when couple names, venue,
 * start instant AND design-photo path (legacy or current) all exactly
 * match the seed. A real wedding that merely shares the couple names —
 * different date, venue or photo — is a different wedding: never
 * grouped with, repaired over, or de-duplicated into the house wedding.
 */
export function permanentFor(w: WeddingLike): WeddingLike | undefined {
  if (!w) return undefined;
  const t = safeTime(w.starts_at);
  if (t === null) return undefined;
  return PERMANENT_WEDDINGS.find((seed) =>
    coupleKey(seed) === coupleKey(w) &&
    normVenue(seed.venue) === normVenue(w.venue) &&
    safeTime(seed.starts_at) === t &&
    seedPhotoPath(seed) !== "" &&
    seedPhotoPath(seed) === seedPhotoPath(w)
  );
}

export function houseKey(w: WeddingLike): string | null {
  const seed = permanentFor(w);
  return seed ? `house|${seed.id}` : null;
}

/**
 * Identity of one wedding across duplicate database rows. ONLY exact
 * house-seed duplicates group together (see permanentFor). Every real
 * wedding is its own group keyed by its row id — guests, door and
 * money can never cross between weddings.
 */
export function weddingGroupKey(w: WeddingLike): string {
  const house = houseKey(w);
  if (house) return house;
  if (w.id) return `wedding|${w.id}`;
  return `wedding|noid|${coupleKey(w)}|${safeTime(w.starts_at) ?? "nodate"}|${normVenue(w.venue)}|${seedPhotoPath(w)}`;
}

/**
 * Server de-duplication (the old shared dedupeWeddings, house-aware):
 * exact house-seed duplicates collapse into one row carrying
 * `invitation_count` summed across ALL duplicate rows and
 * `duplicate_ids` listing every row id — invitations under a duplicate
 * row are never lost behind de-duplication. A house row with no photo
 * falls back to that couple's own design photo. Photo paths are
 * rewritten to current style-name files.
 */
export function dedupeWeddingsServer<T extends WeddingLike>(rows: T[]): T[] {
  const ordered = [...rows].sort((a, b) => {
    const ta = safeTime(a.created_at) ?? safeTime(a.starts_at) ?? 0;
    const tb = safeTime(b.created_at) ?? safeTime(b.starts_at) ?? 0;
    return ta - tb;
  });
  const seen = new Map<string, { at: number; ids: string[]; total: number; keptCount: number }>();
  const out: T[] = [];
  for (const w of ordered) {
    const k = weddingGroupKey(w);
    let row = withCurrentPhotoPaths(w);
    if (!row.design_photo_url && !row.couple_photo_url) {
      const seed = permanentFor(w);
      if (seed?.design_photo_url) row = { ...row, design_photo_url: seed.design_photo_url };
    }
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
        group.keptCount = count;
        out[group.at] = row;
      }
      out[group.at] = { ...out[group.at], invitation_count: group.total, duplicate_ids: [...group.ids] } as T;
    }
  }
  return sortByStart(out);
}
