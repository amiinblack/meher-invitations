import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError, audit } from "@/lib/auth";
import { resolveWeddingGroup } from "@/lib/wedding-group";

export const dynamic = "force-dynamic";

/**
 * Door scan/check-in. Admin selects the wedding at the door and scans/enters
 * the guest code or token. A guest from another wedding is rejected.
 * Body: { wedding_id, code, checkin?: boolean }
 */
async function POSTHandler(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const b = await req.json().catch(() => ({}));
  const rawCode = String(b.code || "").trim();
  const code = (rawCode.match(/\/invite\/([^/?#\s]+)/)?.[1] || rawCode).replace(/[^A-Za-z0-9_-]/g, "");
  if (!b.wedding_id || !code) return NextResponse.json({ error: "Select wedding and scan the code" }, { status: 400 });

  const supabase = serviceClient();
  // The selected wedding may be any duplicate row of it (e.g. a remembered
  // id), and the guest may have been made under another duplicate row.
  // Accept any guest whose wedding_id is in the selected group; reject
  // guests of every other wedding. A failed group read is an honest 500,
  // never a silent single-row check that would turn real guests away.
  const group = await resolveWeddingGroup(supabase, String(b.wedding_id), "id,groom_name,bride_name,starts_at");
  if (!group.ok) return NextResponse.json({ error: group.error }, { status: group.status });
  const { data: guest, error: guestError } = await supabase
    .from("guests").select("*").or(`code.eq.${code.toUpperCase()},token.eq.${code}`).maybeSingle();
  if (guestError) return NextResponse.json({ error: "Could not check this invitation. Please try again." }, { status: 500 });
  if (!guest) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });

  if (!group.groupIds.includes(String(guest.wedding_id))) {
    return NextResponse.json(
      { error: "This invitation belongs to a different wedding — not valid at this door.", wrong_wedding: true },
      { status: 403 }
    );
  }
  if (!guest.claimed) {
    return NextResponse.json({ error: "Blank invitation — guest must fill their name first" }, { status: 400 });
  }

  let result = guest;
  if (b.checkin) {
    const { data, error } = await supabase
      .from("guests")
      .update({ checked_in_at: guest.checked_in_at || new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", guest.id).select().single();
    if (error) return NextResponse.json({ error: "Could not check this guest in. Please try again." }, { status: 500 });
    result = data;
    await audit(guest.wedding_id, admin.email, "door_checkin", guest.name);
  }
  // Never leak phone/photo at the door.
  return NextResponse.json({
    guest: { id: result.id, name: result.name, party_size: result.party_size, checked_in_at: result.checked_in_at },
  });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/door/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
