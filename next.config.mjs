/** @type {import('next').NextConfig} */
// Image optimizer may only fetch this project's own Supabase storage —
// never arbitrary HTTPS hosts (SSRF / open image proxy). When the
// Supabase URL is not configured at build time, no remote host is
// allowed; local /designs photos keep working either way.
let supabaseHostname = "";
try {
  supabaseHostname = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "").hostname;
} catch {
  supabaseHostname = "";
}

const NO_STORE = { key: "Cache-Control", value: "no-store, private" };
const NOINDEX = { key: "X-Robots-Tag", value: "noindex, nofollow" };

const nextConfig = {
  poweredByHeader: false,
  images: {
    // §12.5 showcase srcSet widths (384w/640w/800w at q=90).
    imageSizes: [384],
    deviceSizes: [640, 800],
    remotePatterns: supabaseHostname
      ? [
          {
            protocol: "https",
            hostname: supabaseHostname,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
  // Privacy/security headers (§9.8/§9.9). Guest tokens must never leak
  // via Referer or search indexes; gated data must never be cached so
  // Back after sign-out cannot resurrect it.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
        ],
      },
      {
        source: "/invite/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          NOINDEX,
          NO_STORE,
        ],
      },
      { source: "/admin", headers: [NOINDEX, NO_STORE] },
      { source: "/door", headers: [NOINDEX, NO_STORE] },
      { source: "/payments", headers: [NOINDEX, NO_STORE] },
      { source: "/invitations", headers: [NOINDEX, NO_STORE] },
      { source: "/api/admin/:path*", headers: [NO_STORE, NOINDEX] },
      { source: "/api/weddings", headers: [NO_STORE, NOINDEX] },
      { source: "/api/weddings/:path*", headers: [NO_STORE, NOINDEX] },
      { source: "/api/door", headers: [NO_STORE, NOINDEX] },
      { source: "/api/invite/:path*", headers: [NO_STORE, NOINDEX, { key: "Referrer-Policy", value: "no-referrer" }] },
      { source: "/api/orders", headers: [NO_STORE, NOINDEX] },
      { source: "/api/upload", headers: [NO_STORE, NOINDEX] },
    ];
  },
};
export default nextConfig;
