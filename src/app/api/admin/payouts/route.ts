import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError } from "@/lib/auth";
import { resolveWeddingGroup } from "@/lib/wedding-group";

export const dynamic = "force-dynamic";

/**
 * Admin only: payout requests for the Payments page, oldest first so the
 * most urgent (closest to / past the 5-minute promise) is on top.
 * ?wedding_id=<id> limits to one wedding; without it, all weddings.
 * Never public — phone numbers and holder names live here.
 */
async function GETHandler(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const weddingId = req.nextUrl.searchParams.get("wedding_id") || "";
  const supabase = serviceClient();

  // Filter by the whole duplicate group: payouts can sit under any row of
  // the selected wedding, and the selected id may itself be a remembered
  // duplicate. A failed group read is an honest 500, never a silent
  // single-row filter that would hide waiting guests.
  let groupIds: string[] | null = null;
  if (weddingId) {
    const group = await resolveWeddingGroup(supabase, weddingId, "id,groom_name,bride_name,starts_at");
    if (!group.ok) return NextResponse.json({ error: group.error }, { status: group.status });
    groupIds = group.groupIds;
  }
  let query = supabase
    .from("payout_requests")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1000);
  if (groupIds) query = query.in("wedding_id", groupIds);
  const { data: payouts, error } = await query;
  if (error) return NextResponse.json({ error: "Could not load payments. Please try again." }, { status: 500 });

  const guestIds = Array.from(new Set((payouts || []).map((p: any) => p.guest_id)));
  const weddingIds = Array.from(new Set((payouts || []).map((p: any) => p.wedding_id)));
  const [{ data: guests, error: guestsError }, { data: weddings, error: weddingsError }] = await Promise.all([
    guestIds.length
      ? supabase.from("guests").select("id,name,code").in("id", guestIds)
      : Promise.resolve({ data: [] as any[], error: null }),
    weddingIds.length
      ? supabase.from("weddings").select("id,groom_name,bride_name,venue,starts_at").in("id", weddingIds)
      : Promise.resolve({ data: [] as any[], error: null }),
  ]);
  if (guestsError || weddingsError) {
    return NextResponse.json({ error: "Could not load payments. Please try again." }, { status: 500 });
  }
  const guestById: Record<string, any> = {};
  (guests || []).forEach((g: any) => { guestById[g.id] = g; });
  const weddingById: Record<string, any> = {};
  (weddings || []).forEach((w: any) => { weddingById[w.id] = w; });

  return NextResponse.json({
    payouts: (payouts || []).map((p: any) => ({
      ...p,
      guest_name: guestById[p.guest_id]?.name || "",
      guest_code: guestById[p.guest_id]?.code || "",
      wedding_label: weddingById[p.wedding_id]
        ? `${weddingById[p.wedding_id].bride_name} & ${weddingById[p.wedding_id].groom_name}`
        : "",
      wedding_venue: weddingById[p.wedding_id]?.venue || "",
    })),
  });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function GET(...args: any[]) {
  try { return await (GETHandler as any)(...args); }
  catch (e) { console.error("GET src/app/api/admin/payouts/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
