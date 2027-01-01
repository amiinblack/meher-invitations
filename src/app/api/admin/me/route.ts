import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, isError, NO_STORE } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Server decides admin (§9.2): 200 { email } for an approved admin,
 * 401 signed out / bad token, 403 signed in but not an admin.
 * The client never hard-codes an admin email and never trusts a
 * cached "is admin" flag.
 */
async function GETHandler(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (isError(admin)) return admin;
  return NextResponse.json({ email: admin.email }, { headers: NO_STORE });
}

export async function GET(...args: any[]) {
  try { return await (GETHandler as any)(...args); }
  catch (e) {
    console.error("GET src/app/api/admin/me/route.ts failed", e);
    return NextResponse.json(
      { error: "Could not check sign-in. Please try again." },
      { status: 500, headers: NO_STORE }
    );
  }
}
