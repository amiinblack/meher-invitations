import crypto from "crypto";
import { CANONICAL_ORIGIN } from "./brand";

export const PAYMENT_TYPES = ["EVC Plus", "eDahab", "Jeeb"] as const;

export function makeToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export function makeCode(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i++) out += chars[crypto.randomInt(chars.length)];
  return out;
}

/** Single source in wedding-shared (client-safe); re-exported for server callers. */
export { normalizeSomaliPhone } from "./wedding-shared";

export function money(cents: number): string {
  return "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0 });
}

/** Organizer maths, always computed server-side: subtotal + 10% = exact total. */
export function organizerTotals(amountPerPersonCents: number, numberOfPeople: number) {
  const subtotalCents = amountPerPersonCents * numberOfPeople;
  const serviceFeeCents = Math.round(subtotalCents * 0.1);
  return { subtotalCents, serviceFeeCents, totalCents: subtotalCents + serviceFeeCents };
}

export function paymentIsOpen(w: {
  money_hidden: boolean;
  payment_open_manual: boolean;
  payment_unlock_at: string | null;
}): boolean {
  // Open now (manual) wins. A scheduled unlock opens when its time arrives
  // (money stays hidden until then). Close/hide clears both, so closed is closed.
  if (w.payment_open_manual && !w.money_hidden) return true;
  if (w.payment_unlock_at && new Date(w.payment_unlock_at).getTime() <= Date.now()) return true;
  return false;
}

/** A guest has filled their details only when claimed with name + phone. */
export function guestFilled(g: { claimed?: boolean; name?: string; phone?: string }): boolean {
  return !!(g.claimed && (g.name || "").trim() && (g.phone || "").trim());
}

/** Canonical origin only (§10.1) — never an env/preview host. */
export function siteUrl(): string {
  return CANONICAL_ORIGIN;
}

export function mapsUrl(w: { venue: string; location_text: string; venue_lat: number | null; venue_lng: number | null }): string {
  const dest =
    w.venue_lat != null && w.venue_lng != null
      ? `${w.venue_lat},${w.venue_lng}`
      : encodeURIComponent([w.venue, w.location_text].filter(Boolean).join(", "));
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}

export function csvEscape(v: unknown): string {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s; // formula-injection guard
  return `"${s.replace(/"/g, '""')}"`;
}
