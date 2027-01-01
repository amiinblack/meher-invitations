import type { ReactNode } from "react";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Your Meher Invitation",
  description: "Your personal meher invitation: your door pass and your sooryo, safe in your hands. Payment secure — no one leaves until paid.",
  robots: { index: false, follow: false },
  openGraph: { title: `Your Meher Invitation — ${SITE_NAME}`, description: "Your personal meher invitation: your door pass and your sooryo, safe in your hands. Payment secure — no one leaves until paid.", siteName: SITE_NAME, type: "website", locale: "en_US", images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.` }] },
  twitter: { card: "summary_large_image", title: `Your Meher Invitation — ${SITE_NAME}`, description: "Your personal meher invitation: your door pass and your sooryo, safe in your hands. Payment secure — no one leaves until paid.", images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.` }] },
};

export default function InviteLayout({ children }: { children: ReactNode }) {
  return children;
}
