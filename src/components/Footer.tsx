"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "./TopNav";
import { useAuth } from "./AuthProvider";
import { SITE_NAME, contactPhones } from "@/lib/brand";

/**
 * Footer depends on who is looking (§11.8). Public footer: Product +
 * Start columns only — no Admin column, nothing naming sign-in.
 * Admin footer keeps Product + Pages + Admin, plus Sign out. Guest
 * footer has no links and no contact number. Public/admin footers
 * show both user-confirmed numbers from brand.ts (§10.7).
 */
function ProductLinks() {
  return (
    <>
      <Link href="/somali-meher-invitations">Somali meher invitations</Link>
      <Link href="/meher-invitation-designs">Meher invitation designs</Link>
      <Link href="/guest-sooryo-payment">Guest sooryo payment</Link>
      <Link href="/#how-it-works">How it works</Link>
    </>
  );
}

function FooterPhone() {
  const phones = contactPhones();
  if (!phones.length) return null;
  return (
    <>
      {phones.map((phone) => (
        <p className="footer-phone" key={phone.e164}>
          Call or WhatsApp: <a href={`tel:${phone.e164}`}>{phone.display}</a>{" "}
          ·{" "}
          <a
            href={`https://wa.me/${phone.digits}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`WhatsApp ${SITE_NAME} on ${phone.display}`}
          >
            WhatsApp
          </a>
        </p>
      ))}
    </>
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
        <div className="footer-grid footer-grid-public">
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
          <nav className="footer-col" aria-label="Start">
            <h4>Start</h4>
            <Link href="/order">Order for your meher</Link>
            <Link href="/#open-invitation">Open my invitation</Link>
            <Link href="/#designs">See the designs</Link>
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
          <button
            type="button"
            className="footer-signout"
            onClick={() => void auth.signOut()}
            disabled={auth.signingOut}
          >
            {auth.signingOut ? "Signing out…" : "Sign out"}
          </button>
        </nav>
      </div>
      <div className="footer-base">© {year} {SITE_NAME} · Mogadishu, Somalia</div>
    </footer>
  );
}
