import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit, NO_STORE } from "@/lib/auth";
import { organizerTotals, paymentIsOpen } from "@/lib/utils";
import { PERMANENT_WEDDINGS, dedupeWeddingsServer, permanentFor, withCurrentPhotoPaths } from "@/lib/wedding-seed";
import { checkPhotoUrl } from "@/lib/photo-url";

export const dynamic = "force-dynamic";

/**
 * The 4 house weddings are always there AND fully manageable in Admin.
 * Seeding is INSERT-ONLY and runs on this admin-only GET (§9.8), so it
 * must never delete or overwrite a row: a read deleting data can cascade
 * away a row that just received a guest or payout. A house wedding is
 * present only when an exact house-seed row exists (names + venue +
 * date + design-photo path — see permanentFor); a real same-name
 * wedding never counts as the house wedding and is never touched.
 * If two requests race and insert the same seed twice, the response
 * de-duplicates the exact duplicates for display — rows are left alone.
 */
async function ensurePermanentWeddings(supabase: ReturnType<typeof serviceClient>) {
  try {
    const { data: existing, error: readError } = await supabase
      .from("weddings")
      .select("id,groom_name,bride_name,starts_at,venue,design_photo_url");
    if (readError) {
      console.error("ensurePermanentWeddings read failed", readError.message);
      return;
    }
    const present = new Set(
      (existing || []).map((x: any) => permanentFor(x)?.id).filter(Boolean)
    );
    for (const w of PERMANENT_WEDDINGS) {
      if (!w.id || present.has(w.id)) continue;
      const { error: insertError } = await supabase.from("weddings").insert({
        groom_name: w.groom_name, bride_name: w.bride_name, starts_at: w.starts_at,
        venue: w.venue, location_text: w.location_text, design_style: w.design_style,
        design_photo_url: w.design_photo_url, route_explanation: w.route_explanation,
        amount_per_person_cents: 2000, number_of_people: 100, guest_limit: 100,
        money_hidden: true, payment_open_manual: false,
      });
      if (insertError) console.error("ensurePermanentWeddings insert failed", insertError.message);
    }
  } catch (e) {
    console.error("ensurePermanentWeddings failed", e);
  }
}

/**
 * Admin-only (§9.8/C4): 401 signed out, 403 not admin, no wedding
 * fields either way. Every caller sends the bearer token and only
 * calls after server-verified admin state. House seeding therefore
 * only ever runs for Admin — insert-only, as before.
 */
async function GETHandler(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  try {
    const supabase = serviceClient();
    await ensurePermanentWeddings(supabase);
    const { data, error } = await supabase
      .from("weddings")
      .select(
        "id,groom_name,bride_name,starts_at,created_at,venue,location_text,venue_lat,venue_lng,route_explanation,message,design_style,design_photo_url,couple_photo_url,money_hidden,payment_open_manual,payment_unlock_at"
      )
      .order("starts_at", { ascending: true });
    if (error) return NextResponse.json({ error: "Could not load weddings. Please refresh." }, { status: 500, headers: NO_STORE });
    // Invitation counts per wedding row, so de-duplication can prefer the
    // duplicate row that actually holds invitations (§7: never show 0
    // while invitations exist on another row of the same couple).
    const counts = new Map<string, number>();
    const { data: guestRows, error: guestError } = await supabase.from("guests").select("wedding_id");
    if (guestError) console.error("GET /api/weddings guest count failed", guestError.message);
    for (const g of guestRows || []) counts.set(g.wedding_id, (counts.get(g.wedding_id) || 0) + 1);
    const withCounts = (data || []).map((w: any) => ({ ...w, invitation_count: counts.get(w.id) || 0 }));
    return NextResponse.json({
      // is_permanent is Admin-only here too (§13.5); this GET is gated.
      weddings: dedupeWeddingsServer(withCounts).map((w: any) => ({ ...w, payment_open: paymentIsOpen(w), is_permanent: !!permanentFor(w) })),
    }, { headers: NO_STORE });
  } catch (e) {
    console.error("GET /api/weddings failed", e);
    return NextResponse.json({ error: "Could not load weddings. Please refresh." }, { status: 500, headers: NO_STORE });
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
  const amountRaw = Number(b.amount_per_person_cents ?? 2000);
  const peopleRaw = Number(b.number_of_people ?? 100);
  const guestLimitRaw = Number(b.guest_limit ?? 0);
  if (![amountRaw, peopleRaw, guestLimitRaw].every((n) => Number.isFinite(n) && n >= 0)) {
    return NextResponse.json({ error: "Amount, people and guest limit must be numbers of 0 or more" }, { status: 400 });
  }
  const amount = Math.round(amountRaw);
  const people = Math.round(peopleRaw);
  const designPhoto = checkPhotoUrl(b.design_photo_url, ["design-photos"], { allowLocalDesign: true, label: "Design photo" });
  if (!designPhoto.ok) return NextResponse.json({ error: designPhoto.error }, { status: 400 });
  const couplePhoto = checkPhotoUrl(b.couple_photo_url, ["couple-photos", "design-photos"], { allowLocalDesign: true, label: "Couple photo" });
  if (!couplePhoto.ok) return NextResponse.json({ error: couplePhoto.error }, { status: 400 });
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
      design_photo_url: designPhoto.value,
      couple_photo_url: couplePhoto.value,
      amount_per_person_cents: amount,
      number_of_people: people,
      guest_limit: Math.round(guestLimitRaw),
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
  return NextResponse.json({ wedding: withCurrentPhotoPaths(data), totals: organizerTotals(amount, people) }, { headers: NO_STORE });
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
