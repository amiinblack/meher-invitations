import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError } from "@/lib/auth";
import { csvEscape } from "@/lib/utils";
import { resolveWeddingGroup } from "@/lib/wedding-group";
import { inviteUrl } from "@/lib/brand";

export const dynamic = "force-dynamic";

/** Admin: CSV export for one wedding. ?type=guests|payouts */
async function GETHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const type = req.nextUrl.searchParams.get("type") || "guests";
  if (type !== "guests" && type !== "payouts") {
    return NextResponse.json({ error: "Unknown export type" }, { status: 400 });
  }
  const supabase = serviceClient();
  // Whole duplicate group, whichever row the invitations/payouts were made
  // under — and a failed read is an honest error, never an empty CSV that
  // looks like nobody was invited / nobody requested payment.
  const group = await resolveWeddingGroup(supabase, params.id, "id,groom_name,bride_name,starts_at");
  if (!group.ok) return NextResponse.json({ error: group.error }, { status: group.status });
  let csv = "";

  if (type === "payouts") {
    const { data, error } = await supabase.from("payout_requests").select("*").in("wedding_id", group.groupIds).order("created_at");
    if (error) return NextResponse.json({ error: "Could not load payments for the CSV. Please try again." }, { status: 500 });
    csv = "holder_name,phone,payment_type,amount_usd,status,submitted,paid_at\n" +
      (data || []).map((p: any) =>
        [p.holder_name, p.phone, p.payment_type, (p.amount_cents / 100).toFixed(2), p.status, p.created_at, p.paid_at || ""]
          .map(csvEscape).join(",")
      ).join("\n");
  } else {
    const { data, error } = await supabase.from("guests").select("*").in("wedding_id", group.groupIds).order("created_at");
    if (error) return NextResponse.json({ error: "Could not load invitations for the CSV. Please try again." }, { status: 500 });
    csv = "name,phone,code,claimed,checked_in,party_size,side,invite_link\n" +
      (data || []).map((g: any) =>
        [g.name, g.phone, g.code, g.claimed ? "yes" : "no", g.checked_in_at || "", g.party_size, g.side, g.token ? inviteUrl(g.token) : ""]
          .map(csvEscape).join(",")
      ).join("\n");
  }

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${type}-${params.id}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function GET(...args: any[]) {
  try { return await (GETHandler as any)(...args); }
  catch (e) { console.error("GET src/app/api/admin/weddings/[id]/export/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
