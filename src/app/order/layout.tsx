import type { ReactNode } from "react";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/brand";

const DESCRIPTION =
  `Order ${SITE_NAME} for your meher: choose a design or bring your own photo. Guests are welcomed by name and paid their sooryo secure — no one leaves until paid.`;

export const metadata: Metadata = {
  title: "Order a Meher Invitation",
  description: DESCRIPTION,
  alternates: { canonical: "/order" },
  openGraph: {
    title: `Order a Meher Invitation — ${SITE_NAME}`,
    description: DESCRIPTION,
    url: "/order",
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [{
      url: "/og.png", width: 1200, height: 630,
      alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.`,
    }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Order a Meher Invitation — ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [{
      url: "/og.png", width: 1200, height: 630,
      alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.`,
    }],
  },
};

export default function OrderLayout({ children }: { children: ReactNode }) {
  return children;
}
