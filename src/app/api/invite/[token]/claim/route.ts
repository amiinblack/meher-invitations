import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { audit } from "@/lib/auth";
import { normalizeSomaliPhone } from "@/lib/utils";
import { checkPhotoUrl } from "@/lib/photo-url";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const NOT_SAVED = "Not saved — please tap Save again. If it keeps failing, contact the organizer.";

/**
 * Guest fills name + phone (+ optional own photo) once, then locked.
 * Guest photo/phone are stored for Admin and NEVER rendered into the
 * invitation photo or bottom strip — name only.
 *
 * Persistence contract: success is returned ONLY after the guests row is
 * re-read from Supabase and the stored name/phone/claimed/details_locked
 * match what was submitted. Any mismatch is an honest "not saved" error,
 * never a success the database cannot back up on refresh.
 */
async function POSTHandler(req: NextRequest, { params }: { params: { token: string } }) {
  const b = await req.json().catch(() => ({}));
  const supabase = serviceClient();
  const key = params.token.replace(/[^A-Za-z0-9_-]/g, "");
  const { data: guest, error: guestError } = await supabase
    .from("guests").select("*")
    .or(`token.eq.${key},code.eq.${key.toUpperCase()}`)
    .maybeSingle();
  if (guestError) return NextResponse.json({ error: NOT_SAVED }, { status: 500, headers: NO_STORE });
  if (!guest) return NextResponse.json({ error: "Invitation not found" }, { status: 404, headers: NO_STORE });

  const { data: wedding, error: weddingError } = await supabase
    .from("weddings").select("*").eq("id", guest.wedding_id).single();
  if (weddingError || !wedding) return NextResponse.json({ error: NOT_SAVED }, { status: 500, headers: NO_STORE });

  const LOCKED_LINE = "Your name and number are saved. Contact the organizer if something is wrong.";
  const locked =
    guest.details_locked === true ||
    !!guest.checked_in_at ||
    (wedding.edit_lock_at && new Date(wedding.edit_lock_at).getTime() <= Date.now());
  // Once saved, name + phone are locked: direct API calls are rejected too.
  // (Admin "Unlock" clears details_locked — that is the correction path,
  // and the next save locks again.)
  if (locked) return NextResponse.json({ error: LOCKED_LINE }, { status: 403, headers: NO_STORE });

  const name = String(b.name || "").trim().slice(0, 120);
  const phone = normalizeSomaliPhone(String(b.phone || ""));
  if (!name) return NextResponse.json({ error: "Not saved — enter your name, then tap Save again." }, { status: 400, headers: NO_STORE });
  if (!phone) return NextResponse.json({ error: "Not saved — enter a valid Somali phone number (for example +252 61 000 0000), then tap Save again." }, { status: 400, headers: NO_STORE });

  // Admin pre-filled name/phone at creation: the guest may confirm the
  // same details, but a different person cannot overwrite them.
  if (!guest.claimed && guest.name && name.toLowerCase() !== String(guest.name).trim().toLowerCase()) {
    return NextResponse.json({ error: LOCKED_LINE }, { status: 403, headers: NO_STORE });
  }
  if (!guest.claimed && guest.phone && phone !== normalizeSomaliPhone(String(guest.phone))) {
    return NextResponse.json({ error: LOCKED_LINE }, { status: 403, headers: NO_STORE });
  }

  // Guest photo may only be an upload into our own guest-photos
  // bucket — never an arbitrary external/other-guest-bucket URL.
  // (The stored path is 256-bit random, so holding the URL is the
  // proof it came from this guest's upload.)
  let photoUrl: string | null = guest.photo_url || null;
  if (b.photo_url) {
    const check = checkPhotoUrl(b.photo_url, ["guest-photos"], { label: "Your photo" });
    if (!check.ok) {
      return NextResponse.json(
        { error: "Not saved — your photo did not upload properly. Please add the photo again, then tap Save." },
        { status: 400, headers: NO_STORE }
      );
    }
    photoUrl = check.value;
  }

  const finalName = !guest.claimed && guest.name ? String(guest.name).trim() : name;
  const finalPhone = !guest.claimed && guest.phone ? normalizeSomaliPhone(String(guest.phone)) : phone;

  // Conditional update: only while still unlocked, so two simultaneous
  // claims cannot both win — the second gets the locked line.
  // NULL-safe: rows created before details_locked existed may hold NULL,
  // and `.eq("details_locked", false)` would silently match zero rows,
  // making a save look done in-session but vanish on refresh.
  const { data, error } = await supabase
    .from("guests")
    .update({
      name: finalName,
      phone: finalPhone,
      claimed: true, details_locked: true,
      photo_url: photoUrl,
      party_size: Math.min(20, Math.max(1, Math.round(Number(b.party_size ?? guest.party_size ?? 1)))),
      updated_at: new Date().toISOString(),
    })
    .eq("id", guest.id)
    .or("details_locked.eq.false,details_locked.is.null")
    .select().maybeSingle();
  if (error) return NextResponse.json({ error: NOT_SAVED }, { status: 500, headers: NO_STORE });
  if (!data) return NextResponse.json({ error: LOCKED_LINE }, { status: 403, headers: NO_STORE });

  // Proof path: re-read the row fresh from the database and compare.
  // Success below is built from this stored row, never from the request.
  const { data: stored, error: readError } = await supabase
    .from("guests")
    .select("id,name,phone,code,claimed,details_locked,wedding_id")
    .eq("id", guest.id)
    .single();
  if (
    readError || !stored ||
    stored.wedding_id !== guest.wedding_id ||
    String(stored.name || "").trim() !== finalName ||
    normalizeSomaliPhone(String(stored.phone || "")) !== finalPhone ||
    stored.claimed !== true ||
    stored.details_locked !== true
  ) {
    return NextResponse.json({ error: NOT_SAVED }, { status: 500, headers: NO_STORE });
  }

  await audit(guest.wedding_id, "guest", "invitation_claimed", stored.name);
  return NextResponse.json(
    {
      saved: true,
      guest: {
        id: stored.id, name: stored.name, phone: stored.phone, code: stored.code,
        claimed: true, edit_locked: true, details_locked: true,
      },
    },
    { headers: NO_STORE }
  );
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/invite/[token]/claim/route.ts failed", e); return NextResponse.json({ error: "Not saved — please tap Save again." }, { status: 500 }); }
}
