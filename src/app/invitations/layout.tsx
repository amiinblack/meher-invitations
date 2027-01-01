import type { ReactNode } from "react";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Invitations",
  description: "Wedding invitations. Guests open their personal link; admin signs in with Google.",
  robots: { index: false, follow: false },
  openGraph: { title: `Invitations — ${SITE_NAME}`, description: "Wedding invitations. Guests open their personal link; admin signs in with Google.", siteName: SITE_NAME, type: "website", locale: "en_US", images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.` }] },
  twitter: { card: "summary_large_image", title: `Invitations — ${SITE_NAME}`, description: "Wedding invitations. Guests open their personal link; admin signs in with Google.", images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.` }] },
};

export default function InvitationsLayout({ children }: { children: ReactNode }) {
  return children;
}
