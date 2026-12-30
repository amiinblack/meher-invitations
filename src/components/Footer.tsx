import Link from "next/link";
import { Brand } from "./TopNav";

export default function Footer() {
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
          <Link href="/invitations#open-invitation">Open my invitation</Link>
        </nav>
        <nav className="footer-col" aria-label="Admin">
          <h4>Admin</h4>
          <Link href="/admin#make-invitations">Make invitations</Link>
          <Link href="/door">Door check-in</Link>
          <Link href="/payments">Payments</Link>
          <Link href="/admin">Admin sign in</Link>
        </nav>
      </div>
      <div className="footer-base">© 2026 Meher &amp; Wedding · Mogadishu, Somalia</div>
    </footer>
  );
}
