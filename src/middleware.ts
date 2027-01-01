import { NextResponse, type NextRequest } from "next/server";
import { CANONICAL_ORIGIN } from "@/lib/brand";

/**
 * Canonical host redirect (§10.1) — ENV-GATED, DEFAULT OFF.
 *
 * Canonical URLs already point at https://casuumad.com everywhere
 * (src/lib/brand.ts), but live access on the old host must not break
 * before casuumad.com DNS/HTTPS is verified, so this redirect does
 * nothing until the owner flips it:
 *
 *   CANONICAL_HOST_REDIRECT unset / "0" / "off"  -> no redirect (default)
 *   CANONICAL_HOST_REDIRECT=307                  -> temporary trial redirect
 *   CANONICAL_HOST_REDIRECT=308                  -> permanent redirect
 *
 * Flip steps + preflight: LAUNCH-LOCAL-SEO.md. Changing the env value
 * needs a redeploy — that is the rollback lever (set back to 0 and
 * redeploy, before 308 has been cached by returning browsers).
 *
 * Only the exact old production host (and www.casuumad.com) redirect,
 * preserving path + query byte-for-byte, so old guest links and old
 * Get-paid QRs keep landing on the right invitation/section. Preview
 * deployments (*-git-*.vercel.app), localhost and every other host are
 * never redirected.
 */
const OLD_PRODUCTION_HOST = "meher-invitations.vercel.app";
const WWW_HOST = "www.casuumad.com";

export function middleware(req: NextRequest) {
  const flag = (process.env.CANONICAL_HOST_REDIRECT || "").trim();
  const status = flag === "308" ? 308 : flag === "307" ? 307 : 0;
  if (!status) return NextResponse.next();

  const host = (req.headers.get("host") || "").toLowerCase().split(":")[0];
  if (host !== OLD_PRODUCTION_HOST && host !== WWW_HOST) return NextResponse.next();

  const target = new URL(`${req.nextUrl.pathname}${req.nextUrl.search}`, CANONICAL_ORIGIN);
  return NextResponse.redirect(target, status);
}

export const config = {
  matcher: "/:path*",
};
