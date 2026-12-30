import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Admin: tick Paid (idempotent) or back to requested; delete request to allow resubmit. */
async function POSTHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const b = await req.json().catch(() => ({}));
  const supabase = serviceClient();
  const { data: payout } = await supabase.from("payout_requests").select("*").eq("id", params.id).single();
  if (!payout) return NextResponse.json({ error: "Payment request not found" }, { status: 404 });

  const paid = b.paid !== false;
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
  const supabase = serviceClient();
  const { error } = await supabase.from("payout_requests").delete().eq("id", params.id);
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
