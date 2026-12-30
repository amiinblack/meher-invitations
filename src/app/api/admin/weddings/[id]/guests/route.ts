import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit } from "@/lib/auth";
import { makeToken, makeCode, normalizeSomaliPhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Admin: make guest invitations for this wedding — named, or blank tokens. */
async function POSTHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const b = await req.json().catch(() => ({}));
  const count = Math.min(200, Math.max(1, Math.round(Number(b.count ?? 1))));
  const supabase = serviceClient();

  const { data: wedding } = await supabase.from("weddings").select("id,guest_limit").eq("id", params.id).single();
  if (!wedding) return NextResponse.json({ error: "Wedding not found" }, { status: 404 });

  const { count: existing } = await supabase
    .from("guests").select("id", { count: "exact", head: true }).eq("wedding_id", params.id);
  if (wedding.guest_limit > 0 && (existing || 0) + count > wedding.guest_limit) {
    return NextResponse.json(
      { error: `Guest limit reached (${wedding.guest_limit}). ${existing} invitations already made.` },
      { status: 400 }
    );
  }

  const phone = b.phone ? normalizeSomaliPhone(String(b.phone)) : "";
  if (b.phone && !phone) return NextResponse.json({ error: "Enter a valid Somali phone number" }, { status: 400 });

  const rows = Array.from({ length: count }, () => ({
    wedding_id: params.id,
    token: makeToken(),
    code: makeCode(),
    name: count === 1 ? String(b.name || "").slice(0, 120) : "",
    phone: count === 1 ? phone || "" : "",
    side: String(b.side || "").slice(0, 40),
    party_size: Math.min(20, Math.max(1, Math.round(Number(b.party_size ?? 1)))),
    claimed: false,
  }));

  const { data, error } = await supabase.from("guests").insert(rows).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await audit(params.id, admin.email, "invitations_created", `${count} invitation(s)`);
  return NextResponse.json({ guests: data });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/admin/weddings/[id]/guests/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
