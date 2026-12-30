import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError } from "@/lib/auth";
import crypto from "crypto";

export const dynamic = "force-dynamic";

const BUCKETS = ["design-photos", "couple-photos", "guest-photos"] as const;

/**
 * Photo upload to Supabase Storage (server-side, service role).
 * Admin buckets require admin sign-in. Guest photo requires a valid guest token.
 * Body: multipart form: file, bucket, token? (for guest-photos)
 */
async function POSTHandler(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Send the photo as form data" }, { status: 400 });
  const file = form.get("file") as File | null;
  const bucket = String(form.get("bucket") || "");
  if (!file || !BUCKETS.includes(bucket as any)) {
    return NextResponse.json({ error: "Photo and valid bucket required" }, { status: 400 });
  }
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    return NextResponse.json({ error: "JPEG, PNG or WebP only" }, { status: 400 });
  }
  if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Photo too large (max 8MB)" }, { status: 400 });

  const supabase = serviceClient();
  if (bucket === "guest-photos") {
    const token = String(form.get("token") || "");
    const { data: guest } = await supabase.from("guests").select("id").eq("token", token).maybeSingle();
    if (!guest) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
  } else if (bucket === "couple-photos") {
    const admin = await requireAdmin(req);
    if (isError(admin)) return admin;
  }
  // design-photos: public, so couples can bring their design with a meher order
  // (type/size limited above; admin can replace/remove in Admin).

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage.from(bucket).upload(path, bytes, { contentType: file.type });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/upload/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
