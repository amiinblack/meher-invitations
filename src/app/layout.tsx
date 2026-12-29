import "./globals.css";
import type { ReactNode } from "react";
import { Cormorant_Garamond } from "next/font/google";
import TopNav from "@/components/TopNav";
import Footer from "@/components/Footer";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata = {
  title: "Meher & Wedding — Invitation · Sooryo",
  description:
    "One invitation. Two scans. A calmer meher day. Every guest welcomed by name at the door and paid their sooryo secure.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cormorant.variable}>
      <body>
        <TopNav />
        {children}
        <Footer />
      </body>
    </html>
  );
}
