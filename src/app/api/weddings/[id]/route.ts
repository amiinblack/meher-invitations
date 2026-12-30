import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit } from "@/lib/auth";
import { paymentIsOpen } from "@/lib/utils";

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
  return NextResponse.json({ wedding: { ...data, payment_open: paymentIsOpen(data) } });
}

async function DELETEHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const supabase = serviceClient();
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
