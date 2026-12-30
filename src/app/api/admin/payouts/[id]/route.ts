import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Admin: tick Paid (idempotent) or explicitly Undo Paid back to
 * requested. A PAID payout can never be deleted/reset — that would
 * erase the record and let the guest submit and be paid a second
 * time. Only a still-requested payout may be reset (explicit
 * confirm_reset), so the guest can submit corrected details.
 */
async function POSTHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const b = await req.json().catch(() => ({}));
  const supabase = serviceClient();
  const { data: payout } = await supabase.from("payout_requests").select("*").eq("id", params.id).single();
  if (!payout) return NextResponse.json({ error: "Payment request not found" }, { status: 404 });

  if (typeof b.paid !== "boolean") {
    return NextResponse.json({ error: "Say paid true or false" }, { status: 400 });
  }
  const paid = b.paid;
  const { data, error } = await supabase
    .from("payout_requests")
    .update({
      status: paid ? "paid" : "requested",
      paid_at: paid ? payout.paid_at || new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await audit(payout.wedding_id, admin.email, paid ? "payout_paid" : "payout_unpaid", `${payout.holder_name} ${payout.phone}`);
  return NextResponse.json({ payout: data });
}

async function DELETEHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const b = await req.json().catch(() => ({}));
  const supabase = serviceClient();
  const { data: payout, error: readError } = await supabase
    .from("payout_requests").select("*").eq("id", params.id).maybeSingle();
  if (readError) {
    return NextResponse.json(
      { error: "Payment request was NOT reset — we could not check it. Please try again." },
      { status: 500 }
    );
  }
  if (!payout) return NextResponse.json({ error: "Payment request not found" }, { status: 404 });
  if (payout.status === "paid") {
    return NextResponse.json(
      { error: "Paid payment cannot be reset or deleted — the record is kept so the guest cannot be paid twice. Use Undo Paid only if the money was not actually sent." },
      { status: 409 }
    );
  }
  if (b.confirm_reset !== true) {
    return NextResponse.json(
      { error: "Reset needs explicit confirmation. The guest will be able to submit again." },
      { status: 400 }
    );
  }
  // Audit BEFORE deleting, so the reset itself stays in history.
  await audit(payout.wedding_id, admin.email, "payout_reset", `${payout.holder_name} ${payout.phone} ${payout.amount_cents}`);
  const { error } = await supabase.from("payout_requests").delete().eq("id", params.id).eq("status", "requested");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/admin/payouts/[id]/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
export async function DELETE(...args: any[]) {
  try { return await (DELETEHandler as any)(...args); }
  catch (e) { console.error("DELETE src/app/api/admin/payouts/[id]/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
