import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit } from "@/lib/auth";
import { organizerTotals, paymentIsOpen } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PERMANENT_WEDDINGS = [
  { groom_name: "Sultan", bride_name: "Nafisa", starts_at: "2026-08-14T16:00:00+03:00", venue: "Safaari Grand Wedding Hall", location_text: "Maka Al-Mukarama Road, Mogadishu", design_style: "maroon", design_photo_url: "/designs/design-1-nafisa-sultan.webp", route_explanation: "Safaari Grand Wedding Hall is on Maka Al-Mukarama Road in central Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { groom_name: "Ahmed", bride_name: "Hodan", starts_at: "2026-08-22T16:00:00+03:00", venue: "Jazeera Palace Hotel", location_text: "Airport Road, Mogadishu", design_style: "ivory-gold", design_photo_url: "/designs/design-2-hodan-ahmed.webp", route_explanation: "Jazeera Palace Hotel is on Airport Road, Mogadishu, near Aden Adde International Airport. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { groom_name: "Yusuf", bride_name: "Fadumo", starts_at: "2026-09-04T16:00:00+03:00", venue: "Decale Hotel", location_text: "Airport Road, Mogadishu", design_style: "blush-rose", design_photo_url: "/designs/design-3-fadumo-yusuf.webp", route_explanation: "Decale Hotel is on Airport Road in Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { groom_name: "Khalid", bride_name: "Amina", starts_at: "2026-09-12T16:00:00+03:00", venue: "SYL Hotel", location_text: "Airport Road, Mogadishu", design_style: "midnight", design_photo_url: "/designs/design-4-amina-khalid.webp", route_explanation: "SYL Hotel is on Airport Road in Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
];

const norm = (v: any) => String(v || "").trim().toLowerCase().replace(/\s+/g, " ");
const weddingKey = (w: any) =>
  `${norm(w.groom_name)}|${norm(w.bride_name)}|${new Date(w.starts_at).getTime()}`;

/** The 4 house weddings are always there AND fully manageable in Admin.
 *  Race-safe seeding without a schema change: handle ONE wedding at a time
 *  (check -> insert -> recheck). If a concurrent request inserted the same
 *  wedding first, delete our just-created duplicate, keeping the earliest. */
async function ensurePermanentWeddings(supabase: ReturnType<typeof serviceClient>) {
  for (const w of PERMANENT_WEDDINGS) {
    try {
      const { data: existing } = await supabase
        .from("weddings").select("id,groom_name,bride_name,starts_at,created_at")
        .order("created_at", { ascending: true });
      if ((existing || []).some((x: any) => weddingKey(x) === weddingKey(w))) continue;
      const { data: inserted } = await supabase.from("weddings").insert({
        ...w, amount_per_person_cents: 2000, number_of_people: 100, guest_limit: 100,
        money_hidden: true, payment_open_manual: false,
      }).select("id,created_at").single();
      if (!inserted) continue;
      // Recheck: if another request won the race, remove our duplicate.
      const { data: after } = await supabase
        .from("weddings").select("id,groom_name,bride_name,starts_at,created_at")
        .order("created_at", { ascending: true });
      const same = (after || []).filter((x: any) => weddingKey(x) === weddingKey(w));
      if (same.length > 1 && same[0].id !== inserted.id) {
        await supabase.from("weddings").delete().eq("id", inserted.id);
      }
    } catch { /* homepage still renders from its built-in list */ }
  }
}

/** Drop duplicate rows (same normalized couple + start time), earliest wins. */
function dedupeWeddings(rows: any[]) {
  const seen = new Map<string, any>();
  for (const w of [...rows].sort((a, b) =>
    new Date(a.created_at || a.starts_at).getTime() - new Date(b.created_at || b.starts_at).getTime())) {
    const k = weddingKey(w);
    if (!seen.has(k)) seen.set(k, w);
  }
  return Array.from(seen.values()).sort((a, b) =>
    new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
}

/** Public: upcoming weddings. Money amounts are never exposed here. */
export async function GET() {
  const supabase = serviceClient();
  await ensurePermanentWeddings(supabase);
  const { data, error } = await supabase
    .from("weddings")
    .select(
      "id,groom_name,bride_name,starts_at,created_at,venue,location_text,venue_lat,venue_lng,route_explanation,message,design_style,design_photo_url,couple_photo_url,money_hidden,payment_open_manual,payment_unlock_at"
    )
    .order("starts_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({
    weddings: dedupeWeddings(data || []).map((w: any) => ({ ...w, payment_open: paymentIsOpen(w) })),
  });
}

/** Admin: create a new, separate wedding. */
export async function POST(req: NextRequest) {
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
