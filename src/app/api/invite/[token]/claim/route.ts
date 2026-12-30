import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { audit } from "@/lib/auth";
import { normalizeSomaliPhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Guest fills name + phone (+ optional own photo) once, then locked.
 * Guest photo/phone are stored for Admin and NEVER rendered into the
 * invitation photo or bottom strip — name only.
 */
async function POSTHandler(req: NextRequest, { params }: { params: { token: string } }) {
  const b = await req.json().catch(() => ({}));
  const supabase = serviceClient();
  const { data: guest } = await supabase.from("guests").select("*").or(`token.eq.${params.token.replace(/[^A-Za-z0-9_-]/g, "")},code.eq.${params.token.replace(/[^A-Za-z0-9_-]/g, "").toUpperCase()}`).maybeSingle();
  if (!guest) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });

  const { data: wedding } = await supabase.from("weddings").select("*").eq("id", guest.wedding_id).single();
  const locked =
    guest.details_locked ||
    !!guest.checked_in_at ||
    (wedding?.edit_lock_at && new Date(wedding.edit_lock_at).getTime() <= Date.now());
  if (locked) return NextResponse.json({ error: "Your details are saved and locked." }, { status: 403 });
  if (guest.claimed && guest.name && guest.phone) {
    return NextResponse.json({ error: "Your details are saved and locked." }, { status: 403 });
  }

  const name = String(b.name || "").trim().slice(0, 120);
  const phone = normalizeSomaliPhone(String(b.phone || ""));
  if (!name) return NextResponse.json({ error: "Enter your name" }, { status: 400 });
  if (!phone) return NextResponse.json({ error: "Enter a valid Somali phone number" }, { status: 400 });

  const { data, error } = await supabase
    .from("guests")
    .update({
      name, phone, claimed: true, details_locked: true,
      photo_url: b.photo_url || guest.photo_url || null,
      party_size: Math.min(20, Math.max(1, Math.round(Number(b.party_size ?? guest.party_size ?? 1)))),
      updated_at: new Date().toISOString(),
    })
    .eq("id", guest.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await audit(guest.wedding_id, "guest", "invitation_claimed", name);
  return NextResponse.json({ guest: { id: data.id, name: data.name, claimed: true } });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/invite/[token]/claim/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
