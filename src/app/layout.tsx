import "./globals.css";
import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond } from "next/font/google";
import TopNav from "@/components/TopNav";
import Footer from "@/components/Footer";
import AuthProvider from "@/components/AuthProvider";
import { SITE_NAME, SITE_TAGLINE, siteOrigin } from "@/lib/brand";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
};

/**
 * Search-engine site verification (§10.10), env-provided by the owner
 * from Search Console / Bing Webmaster Tools. Unset = no tag rendered.
 * Google: GOOGLE_SITE_VERIFICATION. Bing: BING_SITE_VERIFICATION
 * (BING_VERIFICATION also accepted). Values are the content= codes
 * only, never invented here.
 */
const googleVerification = (process.env.GOOGLE_SITE_VERIFICATION || "").trim();
const bingVerification = (
  process.env.BING_SITE_VERIFICATION ||
  process.env.BING_VERIFICATION ||
  ""
).trim();
const verification: Metadata["verification"] = {
  ...(googleVerification ? { google: googleVerification } : {}),
  ...(bingVerification ? { other: { "msvalidate.01": bingVerification } } : {}),
};

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: {
    default: `${SITE_NAME} — Somali Meher Wedding Invitations | Door Check-In & Guest Sooryo`,
    template: `%s — ${SITE_NAME}`,
  },
  description:
    `${SITE_NAME} gives every meher guest a personal invitation with two scans: welcomed by name at the door, and paid their sooryo secure. No one leaves until paid.`,
  applicationName: SITE_NAME,
  manifest: "/manifest.webmanifest",
  ...(googleVerification || bingVerification ? { verification } : {}),
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  openGraph: {
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    title: `${SITE_NAME} — Somali Meher Wedding Invitations | Door Check-In & Guest Sooryo`,
    description:
      `${SITE_NAME} gives every meher guest a personal invitation with two scans: welcomed by name at the door, and paid their sooryo secure. No one leaves until paid.`,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Somali Meher Wedding Invitations`,
    description:
      "Every guest welcomed by name at the door and paid their sooryo secure. No one leaves until paid.",
    images: [OG_IMAGE],
  },
};

export const viewport: Viewport = {
  themeColor: "#07331d",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cormorant.variable}>
      <body>
        <AuthProvider>
          <TopNav />
          {children}
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
