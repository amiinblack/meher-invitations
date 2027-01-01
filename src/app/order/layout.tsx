import type { ReactNode } from "react";
import type { Metadata } from "next";
import { SITE_NAME, canonicalUrl } from "@/lib/brand";
import { OG_IMAGE, PUBLIC_ROBOTS, orderStructuredData } from "@/lib/seo";

const DESCRIPTION =
  `Order ${SITE_NAME} for your meher: choose a design or bring your own photo. Guests are welcomed by name and paid their sooryo secure — no one leaves until paid.`;

/** /order is public + indexable (§9.7/§10.8); ?design= canonicalises here. */
export const metadata: Metadata = {
  title: "Order a Meher Invitation",
  description: DESCRIPTION,
  alternates: { canonical: canonicalUrl("/order") },
  robots: PUBLIC_ROBOTS,
  openGraph: {
    title: `Order a Meher Invitation — ${SITE_NAME}`,
    description: DESCRIPTION,
    url: canonicalUrl("/order"),
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `Order a Meher Invitation — ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
};

export default function OrderLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orderStructuredData(DESCRIPTION)) }}
      />
      {children}
    </>
  );
}
