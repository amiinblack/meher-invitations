import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { paymentIsOpen, mapsUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Guest view of their own invitation (by secret token). Amount only when open. */
async function GETHandler(_req: NextRequest, { params }: { params: { token: string } }) {
  const supabase = serviceClient();
  const { data: guest } = await supabase.from("guests").select("*").or(`token.eq.${params.token.replace(/[^A-Za-z0-9_-]/g, "")},code.eq.${params.token.replace(/[^A-Za-z0-9_-]/g, "").toUpperCase()}`).maybeSingle();
  if (!guest) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });

  const { data: wedding } = await supabase.from("weddings").select("*").eq("id", guest.wedding_id).single();
  if (!wedding) return NextResponse.json({ error: "Wedding not found" }, { status: 404 });

  const open = paymentIsOpen(wedding);
  const { data: payout } = await supabase
    .from("payout_requests").select("id,status,amount_cents,payment_type,created_at,paid_at")
    .eq("guest_id", guest.id).maybeSingle();

  const editLocked =
    guest.details_locked ||
    !!guest.checked_in_at ||
    (wedding.edit_lock_at && new Date(wedding.edit_lock_at).getTime() <= Date.now());

  return NextResponse.json({
    guest: {
      id: guest.id, name: guest.name, phone: guest.phone, claimed: guest.claimed,
      code: guest.code, party_size: guest.party_size, checked_in_at: guest.checked_in_at,
      has_photo: !!guest.photo_url, edit_locked: !!editLocked,
    },
    wedding: {
      id: wedding.id, groom_name: wedding.groom_name, bride_name: wedding.bride_name,
      starts_at: wedding.starts_at, venue: wedding.venue, location_text: wedding.location_text,
      route_explanation: wedding.route_explanation, message: wedding.message,
      design_style: wedding.design_style, design_photo_url: wedding.design_photo_url,
      couple_photo_url: wedding.couple_photo_url, edit_lock_at: wedding.edit_lock_at,
      payment_open: open,
      amount_cents: open ? wedding.amount_per_person_cents : null,
      maps_url: mapsUrl(wedding),
    },
    payout: payout || null,
  });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function GET(...args: any[]) {
  try { return await (GETHandler as any)(...args); }
  catch (e) { console.error("GET src/app/api/invite/[token]/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
