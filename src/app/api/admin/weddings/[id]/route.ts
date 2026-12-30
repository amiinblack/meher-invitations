import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError } from "@/lib/auth";
import { organizerTotals, paymentIsOpen } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Admin: everything for ONE wedding — guests, payouts, dashboard, audit. */
async function GETHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const supabase = serviceClient();

  const { data: wedding, error } = await supabase.from("weddings").select("*").eq("id", params.id).single();
  if (error || !wedding) return NextResponse.json({ error: "Wedding not found" }, { status: 404 });

  const [{ data: guests }, { data: payouts }, { data: auditLog }] = await Promise.all([
    supabase.from("guests").select("*").eq("wedding_id", params.id).order("created_at", { ascending: false }),
    supabase.from("payout_requests").select("*").eq("wedding_id", params.id).order("created_at", { ascending: false }),
    supabase.from("audit_log").select("*").eq("wedding_id", params.id).order("created_at", { ascending: false }).limit(200),
  ]);

  const totals = organizerTotals(wedding.amount_per_person_cents, wedding.number_of_people);
  const requestedCents = (payouts || []).filter((p: any) => p.status === "requested").reduce((s: number, p: any) => s + p.amount_cents, 0);
  const paidCents = (payouts || []).filter((p: any) => p.status === "paid").reduce((s: number, p: any) => s + p.amount_cents, 0);

  return NextResponse.json({
    wedding: { ...wedding, payment_open: paymentIsOpen(wedding) },
    guests: guests || [],
    payouts: payouts || [],
    audit: auditLog || [],
    dashboard: {
      ...totals,
      requestedCents,
      paidCents,
      remainingCents: Math.max(0, totals.subtotalCents - paidCents),
      invited: (guests || []).length,
      claimed: (guests || []).filter((g: any) => g.claimed).length,
      checkedIn: (guests || []).filter((g: any) => g.checked_in_at).length,
    },
  });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function GET(...args: any[]) {
  try { return await (GETHandler as any)(...args); }
  catch (e) { console.error("GET src/app/api/admin/weddings/[id]/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
