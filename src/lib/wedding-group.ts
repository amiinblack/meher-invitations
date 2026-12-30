import type { SupabaseClient } from "@supabase/supabase-js";
import { weddingGroupKey } from "@/lib/wedding-shared";

/**
 * Server-only: resolve one wedding id to every duplicate row id of that
 * same wedding (see weddingGroupKey). Invitations, payouts and audit rows
 * can live under ANY duplicate row, so every server read/write that is
 * scoped to "this wedding" must scope to the whole group — never just the
 * one row id the client happened to send (which may itself be a remembered
 * duplicate row, not the row Admin currently shows).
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

  const { data: allWeddings, error: groupError } = await supabase
    .from("weddings").select("id,groom_name,bride_name,starts_at");
  if (groupError) {
    console.error("resolveWeddingGroup group read failed", groupError.message);
    return { ok: false, status: 500, error: "Could not load this wedding. Please try again." };
  }

  const groupKey = weddingGroupKey(wedding as any);
  const groupIds = Array.from(new Set([
    id,
    ...(allWeddings || [])
      .filter((x: any) => weddingGroupKey(x) === groupKey)
      .map((x: any) => String(x.id)),
  ]));
  return { ok: true, wedding, groupIds };
}
