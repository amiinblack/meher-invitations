import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit } from "@/lib/auth";
import { makeToken, makeCode } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Admin guest actions: checkin | undo_checkin | lock | unlock | regenerate */
async function POSTHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const b = await req.json().catch(() => ({}));
  const supabase = serviceClient();
  const { data: guest } = await supabase.from("guests").select("*").eq("id", params.id).single();
  if (!guest) return NextResponse.json({ error: "Guest not found" }, { status: 404 });

  let patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (b.action === "checkin") {
    if (!guest.claimed) return NextResponse.json({ error: "Blank invitation — guest must fill their name first" }, { status: 400 });
    patch.checked_in_at = guest.checked_in_at || new Date().toISOString(); // idempotent
  } else if (b.action === "undo_checkin") patch.checked_in_at = null;
  else if (b.action === "lock") patch.details_locked = true;
  else if (b.action === "unlock") patch.details_locked = false;
  else if (b.action === "regenerate") { patch.token = makeToken(); patch.code = makeCode(); }
  else return NextResponse.json({ error: "Unknown action" }, { status: 400 });

  const { data, error } = await supabase.from("guests").update(patch).eq("id", params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await audit(guest.wedding_id, admin.email, `guest_${b.action}`, guest.name || guest.code);
  return NextResponse.json({ guest: data });
}

async function DELETEHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const supabase = serviceClient();
  const { data: guest } = await supabase.from("guests").select("*").eq("id", params.id).single();
  if (!guest) return NextResponse.json({ error: "Guest not found" }, { status: 404 });
  if (guest.checked_in_at) return NextResponse.json({ error: "Checked-in guest cannot be deleted" }, { status: 400 });
  // ANY payout row (requested or paid) blocks deletion: deleting the
  // guest would cascade-erase the payment request/history, and a paid
  // guest could then be invited and paid a second time. Fail closed
  // when the check cannot be read.
  const { data: payouts, error: payoutError } = await supabase
    .from("payout_requests").select("id,status").eq("guest_id", params.id);
  if (payoutError) {
    return NextResponse.json(
      { error: "Invitation was NOT deleted — we could not check this guest's payment history. Please try again." },
      { status: 500 }
    );
  }
  if ((payouts || []).length > 0) {
    const paid = (payouts || []).some((x: any) => x.status === "paid");
    return NextResponse.json(
      {
        error: paid
          ? "Paid guest record cannot be deleted — the payment history is kept so no one is paid twice."
          : "This guest has a payment request waiting, so the invitation cannot be deleted. Reset the payment request first if it was sent by mistake.",
      },
      { status: 409 }
    );
  }
  const { error } = await supabase.from("guests").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await audit(guest.wedding_id, admin.email, "guest_deleted", guest.name || guest.code);
  return NextResponse.json({ ok: true });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/admin/guests/[id]/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
export async function DELETE(...args: any[]) {
  try { return await (DELETEHandler as any)(...args); }
  catch (e) { console.error("DELETE src/app/api/admin/guests/[id]/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
