import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/brand";

/** Robots is guidance, not security (§9.9) — the gate is data-deep (§9.8). */
export default function robots(): MetadataRoute.Robots {
  const origin = siteOrigin();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/order"],
      disallow: ["/admin", "/door", "/payments", "/invitations", "/invite/", "/api/"],
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}
