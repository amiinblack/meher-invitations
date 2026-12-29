import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit } from "@/lib/auth";
import { organizerTotals, paymentIsOpen } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Public: upcoming weddings. Money amounts are never exposed here. */
export async function GET() {
  const supabase = serviceClient();
  const { data, error } = await supabase
    .from("weddings")
    .select(
      "id,groom_name,bride_name,starts_at,venue,location_text,venue_lat,venue_lng,route_explanation,message,design_style,design_photo_url,couple_photo_url,money_hidden,payment_open_manual,payment_unlock_at"
    )
    .order("starts_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({
    weddings: (data || []).map((w: any) => ({ ...w, payment_open: paymentIsOpen(w) })),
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
