import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { currentDesignPath } from "@/lib/wedding-seed";
import { clientIp, rateLimitExceeded, recordRateHit, RATE_LIMIT_ERROR } from "@/lib/rate-limit";
import { paymentIsOpen, mapsUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Guest view of their own invitation (by secret token). Amount only when open. */
async function GETHandler(req: NextRequest, { params }: { params: { token: string } }) {
  // Token guessing throttle: only FAILED lookups count, generous for a
  // hall full of guests; a valid personal link is never blocked by it
  // unless this connection has already failed 120 times in an hour.
  const missKey = `invite-miss:${clientIp(req)}`;
  if (rateLimitExceeded(missKey, 120, 60 * 60 * 1000)) {
    return NextResponse.json({ error: RATE_LIMIT_ERROR }, { status: 429, headers: { "Cache-Control": "no-store, private" } });
  }
  const supabase = serviceClient();
  const key = params.token.replace(/[^A-Za-z0-9_-]/g, "");
  // Same guests row the claim route writes and Admin/door read — name,
  // phone, claimed and details_locked come straight from the database.
  const { data: guest, error: guestError } = await supabase.from("guests").select("*").or(`token.eq.${key},code.eq.${key.toUpperCase()}`).maybeSingle();
  if (guestError) return NextResponse.json({ error: "Could not load your invitation. Please refresh." }, { status: 500, headers: { "Cache-Control": "no-store, private" } });
  if (!guest) {
    recordRateHit(missKey, 60 * 60 * 1000);
    return NextResponse.json({ error: "Invitation not found" }, { status: 404, headers: { "Cache-Control": "no-store, private" } });
  }

  const { data: wedding } = await supabase.from("weddings").select("*").eq("id", guest.wedding_id).single();
  if (!wedding) return NextResponse.json({ error: "Wedding not found" }, { status: 404, headers: { "Cache-Control": "no-store, private" } });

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
      details_locked: guest.details_locked === true,
    },
    wedding: {
      id: wedding.id, groom_name: wedding.groom_name, bride_name: wedding.bride_name,
      starts_at: wedding.starts_at, venue: wedding.venue, location_text: wedding.location_text,
      route_explanation: wedding.route_explanation, message: wedding.message,
      design_style: wedding.design_style, design_photo_url: currentDesignPath(wedding.design_photo_url),
      couple_photo_url: currentDesignPath(wedding.couple_photo_url), edit_lock_at: wedding.edit_lock_at,
      payment_open: open,
      amount_cents: open ? wedding.amount_per_person_cents : null,
      maps_url: mapsUrl(wedding),
    },
    payout: payout || null,
  }, { headers: { "Cache-Control": "no-store, private" } });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function GET(...args: any[]) {
  try { return await (GETHandler as any)(...args); }
  catch (e) { console.error("GET src/app/api/invite/[token]/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
