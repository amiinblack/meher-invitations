import type { Metadata } from "next";
import { PublicContentPage } from "@/components/PublicPage";
import { PAGE_SOMALI } from "@/lib/public-content";
import { publicPageMetadata } from "@/lib/seo";

/** Pillar page (§10.3 Page 1): public, indexable, no wedding data. */
export const metadata: Metadata = publicPageMetadata(PAGE_SOMALI);

export default function Page() {
  return <PublicContentPage page={PAGE_SOMALI} />;
}
