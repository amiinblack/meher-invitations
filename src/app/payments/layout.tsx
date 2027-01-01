import type { ReactNode } from "react";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Payments",
  description: "Every guest paid within five minutes. No one leaves until paid.",
  robots: { index: false, follow: false },
  openGraph: { title: `Payments — ${SITE_NAME}`, description: "Every guest paid within five minutes. No one leaves until paid.", siteName: SITE_NAME, type: "website", locale: "en_US", images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.` }] },
  twitter: { card: "summary_large_image", title: `Payments — ${SITE_NAME}`, description: "Every guest paid within five minutes. No one leaves until paid.", images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.` }] },
};

export default function PaymentsLayout({ children }: { children: ReactNode }) {
  return children;
}
