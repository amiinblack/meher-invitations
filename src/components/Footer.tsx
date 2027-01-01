"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "./TopNav";
import { useAuth } from "./AuthProvider";
import { SITE_NAME } from "@/lib/brand";

/** Footer depends on who is looking (§9.3). Guest footer has no links. */
export default function Footer() {
  const pathname = usePathname() || "/";
  const auth = useAuth();
  const year = new Date().getFullYear();

  if (pathname.startsWith("/invite/")) {
    return (
      <footer className="site-footer site-footer-guest">
        <div className="footer-guest-inner">
          <Brand asLink={false} />
          <p className="footer-tag">Payment secure — no one leaves until paid.</p>
          <div className="footer-base">© {year} {SITE_NAME} · Mogadishu, Somalia</div>
        </div>
      </footer>
    );
  }

  if (auth.status !== "admin") {
    return (
      <footer className="site-footer">
        <div className="footer-grid">
          <div>
            <Brand />
            <p className="footer-tag">
              One invitation. Two scans. A calmer meher day. Payment secure — no one leaves
              until paid, and no one leaves with 2 people&apos;s money.
            </p>
          </div>
          <nav className="footer-col" aria-label="Product">
            <h4>Product</h4>
            <Link href="/#how-it-works">How it works</Link>
            <Link href="/#designs">Designs</Link>
            <Link href="/order">Order for your meher</Link>
          </nav>
          <nav className="footer-col" aria-label="Admin">
            <h4>Admin</h4>
            <Link href="/#admin-sign-in">Admin sign in</Link>
          </nav>
        </div>
        <div className="footer-base">© {year} {SITE_NAME} · Mogadishu, Somalia</div>
      </footer>
    );
  }

  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <Brand />
          <p className="footer-tag">
            One invitation. Two scans. A calmer meher day. Payment secure — no one leaves
            until paid, and no one leaves with 2 people&apos;s money.
          </p>
        </div>
        <nav className="footer-col" aria-label="Product">
          <h4>Product</h4>
          <Link href="/invitations">Invitation</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#designs">Designs</Link>
          <Link href="/order">Order for your meher</Link>
        </nav>
        <nav className="footer-col" aria-label="Pages">
          <h4>Pages</h4>
          <Link href="/invitations">Weddings coming up</Link>
          <Link href="/#get-paid">Get paid</Link>
          <Link href="/#open-invitation">Open my invitation</Link>
        </nav>
        <nav className="footer-col" aria-label="Admin">
          <h4>Admin</h4>
          <Link href="/admin#make-invitations">Make invitations</Link>
          <Link href="/door">Door check-in</Link>
          <Link href="/payments">Payments</Link>
          <Link href="/admin">Admin</Link>
        </nav>
      </div>
      <div className="footer-base">© {year} {SITE_NAME} · Mogadishu, Somalia</div>
    </footer>
  );
}
