import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "./supabase";

/**
 * Admin = signed in with Google (Supabase Auth) AND email in ADMIN_EMAILS.
 * Client sends the Supabase session access token as Authorization: Bearer <token>.
 */
/** Admin/gated responses are never cached (§9.8) — Back must not resurrect them. */
export const NO_STORE = { "Cache-Control": "no-store, private" } as const;

export async function requireAdmin(req: NextRequest): Promise<{ email: string } | NextResponse> {
  const header = req.headers.get("authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Sign in required" }, { status: 401, headers: NO_STORE });

  let supabase;
  try {
    supabase = serviceClient();
  } catch {
    return NextResponse.json({ error: "Sign-in is not available right now. Please try again shortly." }, { status: 500, headers: NO_STORE });
  }
  const { data, error } = await supabase.auth.getUser(token).catch(() => ({ data: { user: null }, error: new Error("auth") }));
  if (error || !data.user?.email) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401, headers: NO_STORE });
  }
  const allow = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!allow.includes(data.user.email.toLowerCase())) {
    return NextResponse.json({ error: "This account is not an admin" }, { status: 403, headers: NO_STORE });
  }
  return { email: data.user.email };
}

export function isError(x: unknown): x is NextResponse {
  return x instanceof NextResponse;
}

export async function audit(weddingId: string | null, actor: string, action: string, detail = "") {
  try {
    await serviceClient().from("audit_log").insert({ wedding_id: weddingId, actor, action, detail });
  } catch {
    // Audit must never break the main action.
  }
}
