import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit } from "@/lib/auth";
import { checkPhotoUrl } from "@/lib/photo-url";

export const dynamic = "force-dynamic";

/** Admin: apply an order — creates a NEW separate wedding, never overwrites. */
async function POSTHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const supabase = serviceClient();
  const { data: order } = await supabase.from("meher_orders").select("*").eq("id", params.id).single();
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.applied_wedding_id) {
    return NextResponse.json({ error: "Order already applied", wedding_id: order.applied_wedding_id }, { status: 409 });
  }

  const { data: wedding, error } = await supabase
    .from("weddings")
    .insert({
      groom_name: order.groom_name,
      bride_name: order.bride_name,
      starts_at: order.starts_at || new Date(Date.now() + 30 * 864e5).toISOString(),
      venue: order.hotel,
      location_text: order.location_text,
      venue_lat: order.venue_lat,
      venue_lng: order.venue_lng,
      message: order.message || "We invite you to our meher and wedding — welcome!",
      design_style: order.design_style,
      design_photo_url: (() => {
        const c = checkPhotoUrl(order.design_photo_url, ["design-photos"], { allowLocalDesign: true });
        return c.ok ? c.value : null;
      })(),
      amount_per_person_cents: order.amount_per_person_cents,
      number_of_people: order.number_of_people,
      guest_limit: order.number_of_people,
      money_hidden: true,
      payment_open_manual: false,
      organizer_name: order.contact_name,
      organizer_contact: order.contact_phone,
    })
    .select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: linked, error: linkError } = await supabase.from("meher_orders")
    .update({ status: "applied", applied_wedding_id: wedding.id, updated_at: new Date().toISOString() })
    .eq("id", params.id).is("applied_wedding_id", null).select("id").maybeSingle();
  if (linkError || !linked) {
    // The wedding exists but the order does not point at it (or a
    // concurrent apply won). Say so honestly instead of reporting a
    // clean apply that would create a duplicate wedding next time.
    console.error("order apply link failed", linkError?.message);
    return NextResponse.json(
      { error: "Wedding was created but the order could not be marked applied. Check Admin weddings before applying again — do not apply twice.", wedding },
      { status: 500 }
    );
  }
  await audit(wedding.id, admin.email, "order_applied", `${order.groom_name} & ${order.bride_name}`);
  return NextResponse.json({ wedding });
}

/** Admin: move order status / delete. */
async function PATCHHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const b = await req.json().catch(() => ({}));
  if (!["new", "contacted", "applied", "done"].includes(b.status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  if (b.status === "applied") {
    return NextResponse.json({ error: "Use Apply — create wedding to apply an order" }, { status: 400 });
  }
  const supabase = serviceClient();
  const { data, error } = await supabase.from("meher_orders")
    .update({ status: b.status, updated_at: new Date().toISOString() }).eq("id", params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ order: data });
}

async function DELETEHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const supabase = serviceClient();
  const { data: order, error: readError } = await supabase
    .from("meher_orders").select("id,applied_wedding_id,status").eq("id", params.id).maybeSingle();
  if (readError) return NextResponse.json({ error: "Order was NOT deleted — we could not check it. Please try again." }, { status: 500 });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.applied_wedding_id) {
    return NextResponse.json(
      { error: "Order was NOT deleted — it already created a wedding, and that link/history is kept." },
      { status: 409 }
    );
  }
  const { error } = await supabase.from("meher_orders").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/admin/orders/[id]/apply/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
export async function PATCH(...args: any[]) {
  try { return await (PATCHHandler as any)(...args); }
  catch (e) { console.error("PATCH src/app/api/admin/orders/[id]/apply/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
export async function DELETE(...args: any[]) {
  try { return await (DELETEHandler as any)(...args); }
  catch (e) { console.error("DELETE src/app/api/admin/orders/[id]/apply/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
