import { NextRequest, NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase";
import { requireAdmin, isError } from "@/lib/auth";
import { clientIp, rateLimit, RATE_LIMIT_ERROR } from "@/lib/rate-limit";
import crypto from "crypto";

export const dynamic = "force-dynamic";

const BUCKETS = ["design-photos", "couple-photos", "guest-photos"] as const;

/** Real image bytes must match the claimed type (no renamed SVG/script). */
function sniffImage(bytes: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

/**
 * Photo upload to Supabase Storage (server-side, service role).
 * Admin buckets require admin sign-in. Guest photo requires a valid
 * guest token. Design photo is public so couples can bring their
 * design with a meher order — rate-limited per IP either way.
 * Stored paths are 256-bit random with no guest id, token, timestamp
 * or original filename, so a guest photo URL cannot be guessed or
 * listed from another guest's URL.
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

  const ip = clientIp(req);
  const supabase = serviceClient();
  let adminUpload = false;
  if (bucket === "guest-photos") {
    const token = String(form.get("token") || "");
    const { data: guest, error: guestError } = await supabase
      .from("guests").select("id").eq("token", token).maybeSingle();
    if (guestError) {
      return NextResponse.json({ error: "Upload failed — please try again." }, { status: 500 });
    }
    if (!guest) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
    // Generous per-IP cap (a hall of guests may share one connection)
    // plus a per-invitation cap so one token cannot fill storage.
    if (!rateLimit(`upload:guest-ip:${ip}`, 120, 10 * 60 * 1000) ||
        !rateLimit(`upload:guest-token:${guest.id}`, 12, 60 * 60 * 1000)) {
      return NextResponse.json({ error: RATE_LIMIT_ERROR }, { status: 429 });
    }
  } else if (bucket === "couple-photos") {
    const admin = await requireAdmin(req);
    if (isError(admin)) return admin;
    adminUpload = true;
  } else {
    // design-photos: public for meher orders; an admin upload (with a
    // valid admin sign-in) is not rate-limited like the public path.
    if (req.headers.get("authorization")) {
      const admin = await requireAdmin(req);
      adminUpload = !isError(admin);
    }
    if (!adminUpload && !rateLimit(`upload:design-ip:${ip}`, 20, 60 * 60 * 1000)) {
      return NextResponse.json({ error: RATE_LIMIT_ERROR }, { status: 429 });
    }
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffImage(bytes);
  if (!sniffed || sniffed !== file.type) {
    return NextResponse.json({ error: "JPEG, PNG or WebP only" }, { status: 400 });
  }
  const ext = sniffed === "image/png" ? "png" : sniffed === "image/webp" ? "webp" : "jpg";
  const path = `${crypto.randomBytes(32).toString("hex")}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, bytes, { contentType: sniffed });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}

// apiErrorWrapper: every API error is JSON, never an empty 500.
export async function POST(...args: any[]) {
  try { return await (POSTHandler as any)(...args); }
  catch (e) { console.error("POST src/app/api/upload/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
