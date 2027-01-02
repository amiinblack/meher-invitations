import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { permanentFor, withCurrentPhotoPaths } from "@/lib/wedding-seed";
import { requireAdmin, isError } from "@/lib/auth";
import { organizerTotals, paymentIsOpen } from "@/lib/utils";
import { resolveWeddingGroup } from "@/lib/wedding-group";
import { storageObjectPath } from "@/lib/photo-url";

export const dynamic = "force-dynamic";

/** Admin: everything for ONE wedding — guests, payouts, dashboard, audit. */
async function GETHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const supabase = serviceClient();

  // Duplicate rows of the same wedding (same couple group) can each hold
  // invitations. The list must show every invitation that exists for this
  // wedding, whichever row it was made under — de-duplication must never
  // hide made invitations from Admin. A failed read is an honest 500,
  // never a silent single-row list.
  const group = await resolveWeddingGroup(supabase, params.id);
  if (!group.ok) {
    return NextResponse.json(
      { error: group.status === 404 ? "Wedding not found" : "Could not load invitations. Please refresh." },
      { status: group.status, headers: { "Cache-Control": "no-store" } }
    );
  }
  const wedding = group.wedding;
  const groupIds = group.groupIds;

  const [{ data: guests, error: guestsError }, { data: payouts, error: payoutsError }, { data: auditLog, error: auditError }] = await Promise.all([
    supabase.from("guests").select("*").in("wedding_id", groupIds).order("created_at", { ascending: false }),
    supabase.from("payout_requests").select("*").in("wedding_id", groupIds).order("created_at", { ascending: false }),
    supabase.from("audit_log").select("*").in("wedding_id", groupIds).order("created_at", { ascending: false }).limit(200),
  ]);

  // A failed read must never render as "no invitations / no names",
  // "no payments requested", or an empty history.
  if (guestsError) return NextResponse.json({ error: "Could not load invitations. Please refresh." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  if (payoutsError) return NextResponse.json({ error: "Could not load payments for this wedding. Please refresh." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  if (auditError) return NextResponse.json({ error: "Could not load this wedding's history. Please refresh." }, { status: 500, headers: { "Cache-Control": "no-store" } });

  // Guest photos are Admin-only: hand Admin a short-lived signed URL
  // for each one instead of the stored public URL. This keeps working
  // when the owner makes the guest-photos bucket private (see
  // supabase/schema.sql) and never exposes a permanent public link.
  const guestsWithPhotos = await Promise.all(
    (guests || []).map(async (g: any) => {
      const path = g.photo_url ? storageObjectPath(g.photo_url, "guest-photos") : null;
      if (!path) return g;
      const { data: signed } = await supabase.storage
        .from("guest-photos").createSignedUrl(path, 60 * 60);
      return signed?.signedUrl ? { ...g, photo_url: signed.signedUrl } : g;
    })
  );

  const totals = organizerTotals(wedding.amount_per_person_cents, wedding.number_of_people);
  const requestedCents = (payouts || []).filter((p: any) => p.status === "requested").reduce((s: number, p: any) => s + p.amount_cents, 0);
  const paidCents = (payouts || []).filter((p: any) => p.status === "paid").reduce((s: number, p: any) => s + p.amount_cents, 0);

  return NextResponse.json({
    // is_permanent: gated Admin-only flag (spec §13.5) so Admin shows
    // no main-photo upload for the house four. Public/guest payloads
    // never carry it or any seed data.
    wedding: { ...withCurrentPhotoPaths(wedding), payment_open: paymentIsOpen(wedding), duplicate_ids: groupIds, is_permanent: !!permanentFor(wedding) },
    guests: guestsWithPhotos,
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
