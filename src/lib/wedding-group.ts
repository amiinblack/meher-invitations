import type { SupabaseClient } from "@supabase/supabase-js";
import { weddingGroupKey } from "@/lib/wedding-shared";

/**
 * Server-only: resolve one wedding id to every duplicate row id of that
 * same wedding (see weddingGroupKey). Only exact house-seed duplicates
 * group; every real wedding resolves to its own row alone, so a guest,
 * payout or audit row can never be read across two different weddings.
 * Invitations under a duplicate house-seed row still belong to that
 * house wedding's list.
 *
 * Honest errors: a failed read is a 500, never a silent fall-back to the
 * single row (that would hide invitations/payouts or bypass the guest
 * limit). Only a truly absent wedding is a 404.
 */
export type WeddingGroupResult =
  | { ok: true; wedding: any; groupIds: string[] }
  | { ok: false; status: 404 | 500; error: string };

export async function resolveWeddingGroup(
  supabase: SupabaseClient,
  weddingId: string,
  select = "*"
): Promise<WeddingGroupResult> {
  const id = String(weddingId || "").trim();
  if (!id) return { ok: false, status: 404, error: "Wedding not found" };

  const { data: wedding, error: weddingError } = await supabase
    .from("weddings").select(select).eq("id", id).maybeSingle();
  if (weddingError) {
    console.error("resolveWeddingGroup wedding read failed", weddingError.message);
    return { ok: false, status: 500, error: "Could not load this wedding. Please try again." };
  }
  if (!wedding) return { ok: false, status: 404, error: "Wedding not found" };

  // Identity fields are always read in full: house-seed matching needs
  // venue + design photo, whatever narrower select the caller asked for.
  const { data: allWeddings, error: groupError } = await supabase
    .from("weddings").select("id,groom_name,bride_name,starts_at,venue,design_photo_url");
  if (groupError) {
    console.error("resolveWeddingGroup group read failed", groupError.message);
    return { ok: false, status: 500, error: "Could not load this wedding. Please try again." };
  }

  const selfRow = (allWeddings || []).find((x: any) => String(x.id) === id) || wedding;
  const groupKey = weddingGroupKey(selfRow as any);
  const groupIds = Array.from(new Set([
    id,
    ...(allWeddings || [])
      .filter((x: any) => weddingGroupKey(x) === groupKey)
      .map((x: any) => String(x.id)),
  ]));
  return { ok: true, wedding, groupIds };
}
