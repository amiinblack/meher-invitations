import type { ReactNode } from "react";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Door Check-In",
  description: "Welcome every guest by name at the door.",
  robots: { index: false, follow: false },
  openGraph: { title: `Door Check-In — ${SITE_NAME}`, description: "Welcome every guest by name at the door.", siteName: SITE_NAME, type: "website", locale: "en_US", images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.` }] },
  twitter: { card: "summary_large_image", title: `Door Check-In — ${SITE_NAME}`, description: "Welcome every guest by name at the door.", images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.` }] },
};

export default function DoorLayout({ children }: { children: ReactNode }) {
  return children;
}
