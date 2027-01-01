import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/brand";

/** Public URLs only (§9.9): homepage gate/marketing and /order. */
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin();
  const lastModified = new Date();
  return [
    { url: `${origin}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/order`, lastModified, changeFrequency: "monthly", priority: 0.8 },
  ];
}
