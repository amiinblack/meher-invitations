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
const nextConfig = {
  poweredByHeader: false,
  images: {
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
};
export default nextConfig;
