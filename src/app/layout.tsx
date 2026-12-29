import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "Meher Invitations",
  description: "Somali meher wedding invitations. One invitation. Two scans. A calmer meher day.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <span className="brand">MEHER INVITATIONS</span>
          <a href="/order">Order for your meher</a>
        </header>
        {children}
      </body>
    </html>
  );
}
