import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError } from "@/lib/auth";
import { normalizeSomaliPhone, organizerTotals } from "@/lib/utils";
import { checkPhotoUrl } from "@/lib/photo-url";
import { clientIp, rateLimit, RATE_LIMIT_ERROR } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Public: couple orders a meher invitation website. */
async function POSTHandler(req: NextRequest) {
  if (!rateLimit(`orders-ip:${clientIp(req)}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ error: RATE_LIMIT_ERROR }, { status: 429 });
  }
  const b = await req.json().catch(() => ({}));
  if (!b.groom_name || !b.bride_name) {
    return NextResponse.json({ error: "Groom and bride names are required" }, { status: 400 });
  }
  const contactPhone = b.contact_phone ? normalizeSomaliPhone(String(b.contact_phone)) : "";
  if (b.contact_phone && !contactPhone) {
    return NextResponse.json({ error: "Enter a valid Somali phone number" }, { status: 400 });
  }
  const amountRaw = Number(b.amount_per_person_cents ?? 2000);
  const peopleRaw = Number(b.number_of_people ?? 100);
  if (![amountRaw, peopleRaw].every((n) => Number.isFinite(n) && n >= 0)) {
    return NextResponse.json({ error: "Amount and number of people must be numbers of 0 or more" }, { status: 400 });
  }
  const amount = Math.round(amountRaw);
  const people = Math.round(peopleRaw);
  if (b.starts_at && !Number.isFinite(new Date(b.starts_at).getTime())) {
    return NextResponse.json({ error: "Enter a valid wedding date and time" }, { status: 400 });
  }
  const designPhoto = checkPhotoUrl(b.design_photo_url, ["design-photos"], { allowLocalDesign: true, label: "Design photo" });
  if (!designPhoto.ok) return NextResponse.json({ error: designPhoto.error }, { status: 400 });
  const supabase = serviceClient();
  const { data, error } = await supabase
    .from("meher_orders")
    .insert({
      groom_name: String(b.groom_name).slice(0, 120),
      bride_name: String(b.bride_name).slice(0, 120),
      starts_at: b.starts_at || null,
      hotel: String(b.hotel || "").slice(0, 200),
      location_text: String(b.location_text || "").slice(0, 300),
      venue_lat: b.venue_lat ?? null,
      venue_lng: b.venue_lng ?? null,
      design_style: String(b.design_style || "emerald-arch").slice(0, 60),
      design_photo_url: designPhoto.value,
      message: String(b.message || "").slice(0, 300),
      amount_per_person_cents: amount,
      number_of_people: people,
      contact_name: String(b.contact_name || "").slice(0, 120),
      contact_phone: contactPhone || "",
    })
    .select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ order: data, totals: organizerTotals(amount, people) });
}

/** Admin: orders inbox. */
async function GETHandler(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const supabase = serviceClient();
  const { data, error } = await supabase.from("meher_orders").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({
    orders: (data || []).map((o: any) => ({
      ...o, totals: organizerTotals(o.amount_per_person_cents, o.number_of_people),
    })),
  });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/orders/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
export async function GET(...args: any[]) {
  try { return await (GETHandler as any)(...args); }
  catch (e) { console.error("GET src/app/api/orders/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
