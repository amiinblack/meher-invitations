import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { withCurrentPhotoPaths, currentDesignPath } from "@/lib/wedding-seed";
import { requireAdmin, isError, audit } from "@/lib/auth";
import { paymentIsOpen } from "@/lib/utils";
import { checkPhotoUrl } from "@/lib/photo-url";
import { resolveWeddingGroup } from "@/lib/wedding-group";

export const dynamic = "force-dynamic";

const ALLOWED = [
  "groom_name", "bride_name", "starts_at", "venue", "location_text", "venue_lat", "venue_lng",
  "route_explanation", "message", "design_style", "design_photo_url", "couple_photo_url",
  "amount_per_person_cents", "number_of_people", "guest_limit", "edit_lock_at",
  "money_hidden", "payment_open_manual", "payment_unlock_at", "organizer_name", "organizer_contact",
] as const;

/** Admin: update one wedding's settings (including unlock / hide money). */
async function PATCHHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const b = await req.json().catch(() => ({}));
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of ALLOWED) if (k in b) patch[k] = b[k];

  // Photo fields may only point at our own storage / local designs.
  if ("design_photo_url" in b) {
    const check = checkPhotoUrl(b.design_photo_url, ["design-photos"], { allowLocalDesign: true, label: "Design photo" });
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
    patch.design_photo_url = currentDesignPath(check.value);
  }
  if ("couple_photo_url" in b) {
    const check = checkPhotoUrl(b.couple_photo_url, ["couple-photos", "design-photos"], { allowLocalDesign: true, label: "Couple photo" });
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });
    patch.couple_photo_url = currentDesignPath(check.value);
  }
  for (const k of ["amount_per_person_cents", "number_of_people", "guest_limit"] as const) {
    if (k in b) {
      const n = Number(b[k]);
      if (!Number.isFinite(n) || n < 0) {
        return NextResponse.json({ error: "Amount, people and guest limit must be numbers of 0 or more" }, { status: 400 });
      }
      patch[k] = Math.round(n);
    }
  }

  // Unlocking now: money visible + open. Hiding: cancel scheduled unlock.
  if (b.unlock_now === true) {
    patch.money_hidden = false;
    patch.payment_open_manual = true;
  }
  if (b.hide_now === true) {
    patch.money_hidden = true;
    patch.payment_open_manual = false;
    patch.payment_unlock_at = null;
  }
  if (b.schedule_unlock_at) {
    // Money stays hidden until the scheduled time, then opens by itself.
    patch.payment_unlock_at = b.schedule_unlock_at;
    patch.payment_open_manual = false;
    patch.money_hidden = true;
  }
  if (b.cancel_schedule === true) patch.payment_unlock_at = null;

  const supabase = serviceClient();
  const { data, error } = await supabase.from("weddings").update(patch).eq("id", params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await audit(params.id, admin.email, "wedding_updated", Object.keys(patch).join(","));
  return NextResponse.json({ wedding: { ...withCurrentPhotoPaths(data), payment_open: paymentIsOpen(data) } });
}

/**
 * Delete is refused whenever the wedding (or its exact house-seed
 * duplicate rows) holds invitations, payout requests, payment/audit
 * history, or an applied order — deleting would cascade and erase
 * guests and payment history. Only a truly empty wedding row can go.
 * Fail closed: if any check cannot be read, nothing is deleted.
 */
async function DELETEHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const supabase = serviceClient();
  const group = await resolveWeddingGroup(supabase, params.id, "id,groom_name,bride_name,starts_at,venue,design_photo_url");
  if (!group.ok) return NextResponse.json({ error: group.error }, { status: group.status });
  const ids = group.groupIds;

  const countOf = async (table: string, column: string) => {
    const { count, error } = await supabase
      .from(table).select("id", { count: "exact", head: true }).in(column, ids);
    if (error || count === null) throw new Error(`${table} check failed: ${error?.message || "no count"}`);
    return count;
  };
  let guests: number, payouts: number, auditRows: number, orders: number;
  try {
    [guests, payouts, auditRows, orders] = await Promise.all([
      countOf("guests", "wedding_id"),
      countOf("payout_requests", "wedding_id"),
      countOf("audit_log", "wedding_id"),
      countOf("meher_orders", "applied_wedding_id"),
    ]);
  } catch (e) {
    console.error("wedding delete guard check failed", e);
    return NextResponse.json(
      { error: "Wedding was NOT deleted — we could not check its guests and payment history. Please try again." },
      { status: 500 }
    );
  }
  if (payouts > 0) {
    return NextResponse.json(
      { error: `Wedding was NOT deleted — it has ${payouts} payment request(s). Payment history is kept so no guest is paid twice.` },
      { status: 409 }
    );
  }
  if (guests > 0) {
    return NextResponse.json(
      { error: `Wedding was NOT deleted — it has ${guests} invitation(s). Delete empty invitations first, or keep this wedding.` },
      { status: 409 }
    );
  }
  if (auditRows > 0 || orders > 0) {
    return NextResponse.json(
      { error: "Wedding was NOT deleted — it has saved history (activity or an applied order) that must be kept." },
      { status: 409 }
    );
  }
  const { error } = await supabase.from("weddings").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function PATCH(...args: any[]) {
  try { return await (PATCHHandler as any)(...args); }
  catch (e) { console.error("PATCH src/app/api/weddings/[id]/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
export async function DELETE(...args: any[]) {
  try { return await (DELETEHandler as any)(...args); }
  catch (e) { console.error("DELETE src/app/api/weddings/[id]/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
