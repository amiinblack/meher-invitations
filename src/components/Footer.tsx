"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "./TopNav";
import { useAuth } from "./AuthProvider";
import { SITE_NAME, contactPhone } from "@/lib/brand";

/**
 * Footer depends on who is looking (§9.3 + §10.4). Guest footer has
 * no links and no contact number. Public/admin Product column links
 * the three content pages. The phone line renders only when the user
 * has provided CONTACT_PHONE (§10.7) — never a placeholder.
 */
function ProductLinks() {
  return (
    <>
      <Link href="/somali-meher-invitations">Somali meher invitations</Link>
      <Link href="/meher-invitation-designs">Meher invitation designs</Link>
      <Link href="/guest-sooryo-payment">Guest sooryo payment</Link>
      <Link href="/#how-it-works">How it works</Link>
      <Link href="/order">Order for your meher</Link>
    </>
  );
}

function FooterPhone() {
  const phone = contactPhone();
  if (!phone) return null;
  return (
    <p className="footer-phone">
      Call or WhatsApp: <a href={`tel:${phone.e164}`}>{phone.display}</a>
    </p>
  );
}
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
            <FooterPhone />
          </div>
          <nav className="footer-col" aria-label="Product">
            <h4>Product</h4>
            <ProductLinks />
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
          <FooterPhone />
        </div>
        <nav className="footer-col" aria-label="Product">
          <h4>Product</h4>
          <ProductLinks />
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
