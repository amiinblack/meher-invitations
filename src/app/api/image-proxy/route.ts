import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MAX_BYTES = 12 * 1024 * 1024;
const TIMEOUT_MS = 10_000;

/**
 * Same-origin fallback for drawing wedding photos into the invitation
 * canvas when a direct cross-origin load fails. Allowlist ONLY: this
 * project's own Supabase public storage. Not an open proxy (no SSRF):
 * any other host/path, embedded credentials, or oversized/slow
 * upstream is refused. Body is streamed with a hard size cap — it is
 * never fully buffered before the cap is checked.
 */
async function GETHandler(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url") || "";
  let target: URL;
  try { target = new URL(raw); } catch {
    return NextResponse.json({ error: "Bad image address" }, { status: 400 });
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  let allowedHost = "";
  try { allowedHost = new URL(supabaseUrl).host; } catch { /* not configured */ }
  const ok =
    target.protocol === "https:" &&
    !target.username && !target.password &&
    allowedHost !== "" &&
    target.host === allowedHost &&
    target.pathname.startsWith("/storage/v1/object/public/");
  if (!ok) return NextResponse.json({ error: "Image not allowed" }, { status: 403 });

  let upstream: Response;
  try {
    upstream = await fetch(target.toString(), {
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return NextResponse.json({ error: "Image could not be loaded" }, { status: 502 });
  }
  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: "Image could not be loaded" }, { status: 502 });
  }
  const type = upstream.headers.get("content-type") || "";
  if (!type.startsWith("image/")) {
    return NextResponse.json({ error: "Not an image" }, { status: 502 });
  }
  const declared = Number(upstream.headers.get("content-length") || 0);
  if (declared > MAX_BYTES) {
    return NextResponse.json({ error: "Image too large" }, { status: 502 });
  }
  // Stream through with a running cap; abort as soon as it is exceeded
  // instead of buffering an unbounded body first.
  const reader = upstream.body.getReader();
  let seen = 0;
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) { controller.close(); return; }
      seen += value.byteLength;
      if (seen > MAX_BYTES) {
        await reader.cancel().catch(() => {});
        controller.error(new Error("Image too large"));
        return;
      }
      controller.enqueue(value);
    },
    cancel() { reader.cancel().catch(() => {}); },
  });
  return new NextResponse(stream, {
    headers: { "Content-Type": type, "Cache-Control": "public, max-age=3600" },
  });
}

export async function GET(...args: any[]) {
  try { return await (GETHandler as any)(...args); }
  catch (e) { console.error("GET src/app/api/image-proxy/route.ts failed", e); return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}
