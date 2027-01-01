import type { MetadataRoute } from "next";
import { canonicalUrl } from "@/lib/brand";
import { CONTENT_UPDATED, PUBLIC_PAGES } from "@/lib/public-content";

/**
 * Sitemap (§10.8): exactly the five public URLs on casuumad.com,
 * with an honest content-change lastModified — never a fresh
 * timestamp on every deploy, and never wedding/guest/admin URLs.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.map((p) => ({
    url: canonicalUrl(p.path),
    lastModified: CONTENT_UPDATED,
    changeFrequency: p.path === "/" ? ("weekly" as const) : ("monthly" as const),
    priority: p.path === "/" ? 1 : p.path === "/order" ? 0.8 : 0.7,
  }));
}
