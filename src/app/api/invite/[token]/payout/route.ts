import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { audit } from "@/lib/auth";
import { normalizeSomaliPhone, paymentIsOpen, PAYMENT_TYPES } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Guest asks to be paid — only their own wedding, only when money is open,
 * only once. DB unique constraints block duplicate token/phone per wedding.
 */
async function POSTHandler(req: NextRequest, { params }: { params: { token: string } }) {
  const b = await req.json().catch(() => ({}));
  const supabase = serviceClient();
  const { data: guest } = await supabase.from("guests").select("*").or(`token.eq.${params.token.replace(/[^A-Za-z0-9_-]/g, "")},code.eq.${params.token.replace(/[^A-Za-z0-9_-]/g, "").toUpperCase()}`).maybeSingle();
  if (!guest) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
  if (!guest.claimed) return NextResponse.json({ error: "Fill your name first" }, { status: 400 });

  const { data: wedding } = await supabase.from("weddings").select("*").eq("id", guest.wedding_id).single();
  if (!wedding) return NextResponse.json({ error: "Wedding not found" }, { status: 404 });
  if (!paymentIsOpen(wedding)) {
    return NextResponse.json(
      { error: "Payment secure. No one leaves until paid. We will open it at the wedding." },
      { status: 403 }
    );
  }

  const phone = normalizeSomaliPhone(String(b.phone || ""));
  const holder = String(b.holder_name || "").trim().slice(0, 120);
  if (!phone) return NextResponse.json({ error: "Enter a valid Somali phone number" }, { status: 400 });
  if (!holder) return NextResponse.json({ error: "Enter the phone holder name" }, { status: 400 });
  if (!PAYMENT_TYPES.includes(b.payment_type)) {
    return NextResponse.json({ error: "Choose EVC Plus, eDahab or Jeeb" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("payout_requests")
    .insert({
      wedding_id: guest.wedding_id,
      guest_id: guest.id,
      phone, holder_name: holder, payment_type: b.payment_type,
      amount_cents: wedding.amount_per_person_cents,
    })
    .select().single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Already submitted. No one leaves with 2 people's money." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  await audit(guest.wedding_id, "guest", "payout_requested", `${holder} ${phone}`);
  return NextResponse.json({
    payout: { id: data.id, status: data.status, amount_cents: data.amount_cents },
    message: "Request success — wait 5 minutes to get paid",
  });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/invite/[token]/payout/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
