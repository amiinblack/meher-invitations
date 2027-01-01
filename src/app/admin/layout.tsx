import type { ReactNode } from "react";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Admin",
  description: "Admin sign-in. Only approved admin emails can manage weddings.",
  robots: { index: false, follow: false },
  openGraph: { title: `Admin — ${SITE_NAME}`, description: "Admin sign-in. Only approved admin emails can manage weddings.", siteName: SITE_NAME, type: "website", locale: "en_US", images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.` }] },
  twitter: { card: "summary_large_image", title: `Admin — ${SITE_NAME}`, description: "Admin sign-in. Only approved admin emails can manage weddings.", images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — One invitation. Two scans. A calmer meher day.` }] },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
