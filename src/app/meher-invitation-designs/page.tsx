import type { Metadata } from "next";
import { PublicContentPage } from "@/components/PublicPage";
import { PAGE_DESIGNS } from "@/lib/public-content";
import { publicPageMetadata } from "@/lib/seo";

/** Designs page (§10.3 Page 2): public, indexable, styles only. */
export const metadata: Metadata = publicPageMetadata(PAGE_DESIGNS);

export default function Page() {
  return <PublicContentPage page={PAGE_DESIGNS} />;
}
