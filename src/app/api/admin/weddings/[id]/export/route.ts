import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError } from "@/lib/auth";
import { csvEscape } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Admin: CSV export for one wedding. ?type=guests|payouts */
async function GETHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  const type = req.nextUrl.searchParams.get("type") || "guests";
  const supabase = serviceClient();
  let csv = "";

  if (type === "payouts") {
    const { data } = await supabase.from("payout_requests").select("*").eq("wedding_id", params.id).order("created_at");
    csv = "holder_name,phone,payment_type,amount_usd,status,submitted,paid_at\n" +
      (data || []).map((p: any) =>
        [p.holder_name, p.phone, p.payment_type, (p.amount_cents / 100).toFixed(2), p.status, p.created_at, p.paid_at || ""]
          .map(csvEscape).join(",")
      ).join("\n");
  } else {
    const { data } = await supabase.from("guests").select("*").eq("wedding_id", params.id).order("created_at");
    csv = "name,phone,code,claimed,checked_in,party_size,side\n" +
      (data || []).map((g: any) =>
        [g.name, g.phone, g.code, g.claimed ? "yes" : "no", g.checked_in_at || "", g.party_size, g.side]
          .map(csvEscape).join(",")
      ).join("\n");
  }

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${type}-${params.id}.csv"`,
    },
  });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function GET(...args: any[]) {
  try { return await (GETHandler as any)(...args); }
  catch (e) { console.error("GET src/app/api/admin/weddings/[id]/export/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
