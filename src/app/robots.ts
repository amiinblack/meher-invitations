import type { MetadataRoute } from "next";
import { canonicalUrl } from "@/lib/brand";
import { PUBLIC_PAGES } from "@/lib/public-content";

/**
 * Robots (§10.6): the five public pages + llms files are open to
 * search and AI crawlers; admin/guest/API paths are disallowed for
 * EVERY group, including each named AI crawler — a named group with
 * only "Allow: /" would silently drop the private-path protection
 * for that crawler. Robots is guidance, not security: the §9.8
 * data-deep gate is what protects wedding/guest data, and public
 * pages contain none.
 */
const ALLOW = [...PUBLIC_PAGES.map((p) => p.path), "/llms.txt", "/llms-full.txt"];
const DISALLOW = ["/admin", "/door", "/payments", "/invitations", "/invite/", "/api/"];

const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
  "Google-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: ALLOW, disallow: DISALLOW },
      ...AI_CRAWLERS.map((userAgent) => ({ userAgent, allow: ALLOW, disallow: DISALLOW })),
    ],
    sitemap: canonicalUrl("/sitemap.xml"),
  };
}
