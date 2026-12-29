import "./globals.css";
import type { ReactNode } from "react";
import TopNav from "@/components/TopNav";

export const metadata = {
  title: "Meher Invitations",
  description: "Somali meher wedding invitations. One invitation. Two scans. A calmer meher day.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <TopNav />
        {children}
        <footer className="footer">Payment secure. No one leaves until paid. No one leaves with 2 people&apos;s money.</footer>
      </body>
    </html>
  );
}
