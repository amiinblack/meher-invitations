import type { Metadata } from "next";
import { PublicContentPage } from "@/components/PublicPage";
import { PAGE_SOORYO } from "@/lib/public-content";
import { publicPageMetadata } from "@/lib/seo";

/** Sooryo payment page (§10.3 Page 3): public, indexable, no amounts. */
export const metadata: Metadata = publicPageMetadata(PAGE_SOORYO);

export default function Page() {
  return <PublicContentPage page={PAGE_SOORYO} />;
}
