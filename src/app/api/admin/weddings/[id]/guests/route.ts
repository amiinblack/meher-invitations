import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit } from "@/lib/auth";
import { makeToken, makeCode, normalizeSomaliPhone } from "@/lib/utils";
import { resolveWeddingGroup } from "@/lib/wedding-group";

export const dynamic = "force-dynamic";

/** Admin: make guest invitations for this wedding — named, or blank tokens. */
async function POSTHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const b = await req.json().catch(() => ({}));
  const count = Math.min(200, Math.max(1, Math.round(Number(b.count ?? 1))));
  const supabase = serviceClient();

  // Guest limit counts invitations across duplicate rows of this wedding,
  // matching the aggregated Admin list. If the wedding/group/count cannot
  // be read, STOP with an honest "not saved" — never fall back to a
  // single-row count, which would silently bypass the guest limit.
  const group = await resolveWeddingGroup(supabase, params.id, "id,guest_limit,groom_name,bride_name,starts_at");
  if (!group.ok) {
    return NextResponse.json(
      { error: group.status === 404 ? "Wedding not found" : "Invitations were not saved — could not check this wedding. Please try again.", saved: 0, requested: count },
      { status: group.status }
    );
  }
  const wedding = group.wedding;
  const { count: existing, error: countError } = await supabase
    .from("guests").select("id", { count: "exact", head: true }).in("wedding_id", group.groupIds);
  if (countError || existing === null) {
    return NextResponse.json(
      { error: "Invitations were not saved — could not count the invitations already made. Please try again.", saved: 0, requested: count },
      { status: 500 }
    );
  }
  if (wedding.guest_limit > 0 && (existing || 0) + count > wedding.guest_limit) {
    return NextResponse.json(
      {
        error: `This wedding's guest limit is ${wedding.guest_limit} and ${existing || 0} invitations are already made, so these were not added. Raise the limit below if you need more.`,
        limit: wedding.guest_limit, existing: existing || 0, requested: count, saved: 0,
      },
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
  if (error) return NextResponse.json({ error: error.message, saved: 0, requested: count }, { status: 500 });
  const saved = data || [];
  await audit(params.id, admin.email, "invitations_created", `${saved.length} invitation(s)`);
  // Confirm exactly what was saved so Admin never shows fake success (§7.2).
  return NextResponse.json({ guests: saved, saved: saved.length, requested: count });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/admin/weddings/[id]/guests/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
