import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit } from "@/lib/auth";
import { organizerTotals, paymentIsOpen } from "@/lib/utils";
import { PERMANENT_WEDDINGS, coupleKey, dedupeWeddings, safeTime } from "@/lib/wedding-shared";

export const dynamic = "force-dynamic";

/**
 * The 4 house weddings are always there AND fully manageable in Admin.
 * Idempotent seeding keyed by couple names ONLY (never date): check ->
 * insert -> recheck. Existing seeded rows still carrying the old 2026 date
 * are moved to the 2027 date; a missing photo is filled with that couple's
 * own design. Duplicate rows are only deleted when they hold no guests
 * (deleting a wedding cascades), and any delete failure is logged, never
 * silent. The response is de-duplicated either way.
 */

/** A wedding row holding guests or payout requests must NEVER be deleted
 *  by seeding/dedupe — deleting cascades and would erase invitations. */
async function holdsGuestsOrPayouts(supabase: ReturnType<typeof serviceClient>, weddingId: string): Promise<boolean> {
  const [{ count: guests, error: gErr }, { count: payouts, error: pErr }] = await Promise.all([
    supabase.from("guests").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
    supabase.from("payout_requests").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
  ]);
  if (gErr || pErr) { console.error("holdsGuestsOrPayouts check failed", gErr?.message, pErr?.message); return true; }
  return (guests ?? 0) > 0 || (payouts ?? 0) > 0;
}

async function ensurePermanentWeddings(supabase: ReturnType<typeof serviceClient>) {
  for (const w of PERMANENT_WEDDINGS) {
    try {
      const { data: existing, error: readError } = await supabase
        .from("weddings").select("id,groom_name,bride_name,starts_at,created_at,design_photo_url")
        .order("created_at", { ascending: true });
      if (readError) { console.error("ensurePermanentWeddings read failed", readError.message); continue; }
      const same = (existing || []).filter((x: any) => coupleKey(x) === coupleKey(w));
      if (same.length === 0) {
        const { data: inserted, error: insertError } = await supabase.from("weddings").insert({
          groom_name: w.groom_name, bride_name: w.bride_name, starts_at: w.starts_at,
          venue: w.venue, location_text: w.location_text, design_style: w.design_style,
          design_photo_url: w.design_photo_url, route_explanation: w.route_explanation,
          amount_per_person_cents: 2000, number_of_people: 100, guest_limit: 100,
          money_hidden: true, payment_open_manual: false,
        }).select("id,created_at").single();
        if (insertError || !inserted) {
          console.error("ensurePermanentWeddings insert failed", insertError?.message);
          continue;
        }
        // Recheck: a concurrent request may have inserted the same couple.
        const { data: after } = await supabase
          .from("weddings").select("id,groom_name,bride_name,created_at")
          .order("created_at", { ascending: true });
        const raced = (after || []).filter((x: any) => coupleKey(x) === coupleKey(w));
        if (raced.length > 1 && raced[0].id !== inserted.id && !(await holdsGuestsOrPayouts(supabase, inserted.id))) {
          const { error: delError } = await supabase.from("weddings").delete().eq("id", inserted.id);
          if (delError) console.error("ensurePermanentWeddings duplicate delete failed", delError.message);
        }
        continue;
      }
      // Keep the earliest row; repair old seed date / missing photo on it.
      const keep = same[0];
      const patch: Record<string, unknown> = {};
      const keepTime = safeTime(keep.starts_at);
      const seedTime = safeTime(w.starts_at);
      if (keepTime !== null && seedTime !== null && keepTime < seedTime &&
          new Date(keepTime).getUTCFullYear() < 2027) {
        patch.starts_at = w.starts_at;
      }
      if (!keep.design_photo_url && w.design_photo_url) patch.design_photo_url = w.design_photo_url;
      if (Object.keys(patch).length) {
        const { error: updError } = await supabase.from("weddings").update(patch).eq("id", keep.id);
        if (updError) console.error("ensurePermanentWeddings repair failed", updError.message);
      }
      // Extra duplicate rows: delete only when they hold no guests AND no
      // payout requests. Otherwise keep the row; response de-duplicates it.
      for (const dup of same.slice(1)) {
        if (await holdsGuestsOrPayouts(supabase, dup.id)) {
          console.error(`Duplicate wedding ${dup.id} kept: it holds guests or payout requests; response de-duplicates it.`);
          continue;
        }
        const { error: delError } = await supabase.from("weddings").delete().eq("id", dup.id);
        if (delError) console.error("ensurePermanentWeddings duplicate delete failed", delError.message);
      }
    } catch (e) {
      console.error("ensurePermanentWeddings failed", e);
    }
  }
}

/** Public: upcoming weddings. Money amounts are never exposed here. */
async function GETHandler() {
  try {
    const supabase = serviceClient();
    await ensurePermanentWeddings(supabase);
    const { data, error } = await supabase
      .from("weddings")
      .select(
        "id,groom_name,bride_name,starts_at,created_at,venue,location_text,venue_lat,venue_lng,route_explanation,message,design_style,design_photo_url,couple_photo_url,money_hidden,payment_open_manual,payment_unlock_at"
      )
      .order("starts_at", { ascending: true });
    if (error) return NextResponse.json({ error: "Could not load weddings. Please refresh." }, { status: 500 });
    // Invitation counts per wedding row, so de-duplication can prefer the
    // duplicate row that actually holds invitations (§7: never show 0
    // while invitations exist on another row of the same couple).
    const counts = new Map<string, number>();
    const { data: guestRows, error: guestError } = await supabase.from("guests").select("wedding_id");
    if (guestError) console.error("GET /api/weddings guest count failed", guestError.message);
    for (const g of guestRows || []) counts.set(g.wedding_id, (counts.get(g.wedding_id) || 0) + 1);
    const withCounts = (data || []).map((w: any) => ({ ...w, invitation_count: counts.get(w.id) || 0 }));
    return NextResponse.json({
      weddings: dedupeWeddings(withCounts).map((w: any) => ({ ...w, payment_open: paymentIsOpen(w) })),
    });
  } catch (e) {
    console.error("GET /api/weddings failed", e);
    return NextResponse.json({ error: "Could not load weddings. Please refresh." }, { status: 500 });
  }
}

/** Admin: create a new, separate wedding. */
async function POSTHandler(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const b = await req.json().catch(() => ({}));
  if (!b.groom_name || !b.bride_name || !b.starts_at) {
    return NextResponse.json({ error: "Groom name, bride name and date are required" }, { status: 400 });
  }
  const amount = Math.max(0, Math.round(Number(b.amount_per_person_cents ?? 2000)));
  const people = Math.max(0, Math.round(Number(b.number_of_people ?? 100)));
  const supabase = serviceClient();
  const { data, error } = await supabase
    .from("weddings")
    .insert({
      groom_name: String(b.groom_name).slice(0, 120),
      bride_name: String(b.bride_name).slice(0, 120),
      starts_at: b.starts_at,
      venue: String(b.venue || "").slice(0, 200),
      location_text: String(b.location_text || "").slice(0, 300),
      venue_lat: b.venue_lat ?? null,
      venue_lng: b.venue_lng ?? null,
      route_explanation: String(b.route_explanation || "").slice(0, 1000),
      message: String(b.message || "We invite you to our meher and wedding — welcome!").slice(0, 300),
      design_style: String(b.design_style || "emerald-arch").slice(0, 60),
      design_photo_url: b.design_photo_url || null,
      couple_photo_url: b.couple_photo_url || null,
      amount_per_person_cents: amount,
      number_of_people: people,
      guest_limit: Math.max(0, Math.round(Number(b.guest_limit ?? 0))),
      edit_lock_at: b.edit_lock_at || null,
      money_hidden: true,
      payment_open_manual: false,
      payment_unlock_at: b.payment_unlock_at || null,
      organizer_name: String(b.organizer_name || "").slice(0, 120),
      organizer_contact: String(b.organizer_contact || "").slice(0, 60),
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await audit(data.id, admin.email, "wedding_created", `${data.groom_name} & ${data.bride_name}`);
  return NextResponse.json({ wedding: data, totals: organizerTotals(amount, people) });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function GET(...args: any[]) {
  try { return await (GETHandler as any)(...args); }
  catch (e) { console.error("GET src/app/api/weddings/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/weddings/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
