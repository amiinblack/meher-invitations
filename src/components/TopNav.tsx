"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RingsIcon } from "./Artwork";
import { useAuth } from "./AuthProvider";
import { SITE_NAME, SITE_SUBLINE } from "@/lib/brand";

/**
 * Navigation depends on who is looking (§11.7). The public nav shows
 * only the necessary public pages — no Admin, no sign-in, at any
 * width — and it is ALWAYS rendered: in the server HTML, for no-JS
 * visitors, while auth is checking/verifying, and if the auth check
 * fails. It swaps to the admin set only after server verification
 * (status "admin"), never before. Admin signs in separately by
 * typing casuumad.com/admin. A guest is never one tap from the
 * wedding list.
 *
 * Public sets (CSS shows/hides by width; one row, never scrolling):
 *   phone   ≤640px   Brand · Designs · Order
 *   tablet  641–1023 Brand · Home · Invitations · Designs · Order
 *   desktop ≥1024px  Brand · Home · Invitations · Designs · Sooryo · Contact · Order
 * On the phone the brand is the Home link.
 */
const PUBLIC_LINKS = [
  { href: "/", label: "Home", show: "nav-tablet-up" },
  { href: "/somali-meher-invitations", label: "Invitations", show: "nav-tablet-up" },
  { href: "/meher-invitation-designs", label: "Designs", show: "" },
  { href: "/guest-sooryo-payment", label: "Sooryo", show: "nav-desktop-only" },
  { href: "/#contact", label: "Contact", show: "nav-desktop-only" },
  { href: "/order", label: "Order", show: "nav-order" },
];

const ADMIN_LINKS = [
  { href: "/invitations", label: "Invitation" },
  { href: "/order", label: "Order" },
  { href: "/door", label: "Door" },
  { href: "/payments", label: "Payments" },
  { href: "/admin#make-invitations", label: "Make invitations" },
  { href: "/admin", label: "Admin" },
];

export function Brand({ asLink = true }: { asLink?: boolean }) {
  const inner = (
    <>
      <span className="brand-tile" aria-hidden="true"><RingsIcon size={25} /></span>
      <span>
        <span className="brand-name">{SITE_NAME}</span>
        <span className="brand-sub">{SITE_SUBLINE}</span>
      </span>
    </>
  );
  if (!asLink) {
    return <span className="brand" aria-label={SITE_NAME}>{inner}</span>;
  }
  return (
    <Link href="/" className="brand" aria-label={`${SITE_NAME} home`}>
      {inner}
    </Link>
  );
}

function isAdminActive(href: string, pathname: string) {
  if (href === "/admin#make-invitations") return false;
  return pathname === href;
}

export default function TopNav() {
  const pathname = usePathname() || "/";
  const auth = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const isGuest = pathname.startsWith("/invite/");

  // Shadow only after the page actually scrolls (§8).
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Admin active pill glides to the current link instead of jumping;
  // on the phone strip the active link is scrolled into view.
  useEffect(() => {
    const measure = () => {
      const nav = navRef.current;
      const active = nav?.querySelector<HTMLElement>("a.active");
      if (!nav || !active || auth.status !== "admin") { setPill(null); return; }
      setPill({ x: active.offsetLeft, w: active.offsetWidth });
    };
    measure();
    const active = navRef.current?.querySelector<HTMLElement>("a.active");
    active?.scrollIntoView({ block: "nearest", inline: "nearest" });
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [pathname, auth.status]);

  if (isGuest) {
    return (
      <>
        <header className={`topnav${scrolled ? " scrolled" : ""}`}>
          <div className="topnav-inner topnav-guest">
            <Brand asLink={false} />
            <span className="guest-nav-label">Your invitation</span>
          </div>
        </header>
        {auth.status === "admin" && (
          <div className="admin-preview-bar">
            <span>Signed in as {auth.email}</span>
            <Link href="/admin">Back to Admin</Link>
            <button type="button" onClick={() => void auth.signOut()} disabled={auth.signingOut}>
              {auth.signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        )}
      </>
    );
  }

  const isAdmin = auth.status === "admin";

  return (
    <header className={`topnav${scrolled ? " scrolled" : ""}${isAdmin ? " topnav-admin" : ""}`}>
      <div className="topnav-inner">
        <Brand />
        <nav
          className={`topnav-links${isAdmin ? " topnav-links-admin" : ""}`}
          aria-label="Main"
          ref={navRef}
        >
          {pill && isAdmin && (
            <span className="nav-pill" aria-hidden="true"
              style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} />
          )}
          {!isAdmin && (
            <>
              {PUBLIC_LINKS.map((l) => {
                // Hash links (/#contact) are never the current page:
                // no active cue, no aria-current for them.
                const active = !l.href.includes("#") && pathname === l.href;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    prefetch
                    aria-current={active ? "page" : undefined}
                    className={[active ? "active" : "", l.show].filter(Boolean).join(" ") || undefined}
                  >
                    {l.label}
                  </Link>
                );
              })}
              {auth.status === "not-admin" && (
                <button
                  type="button"
                  className="nav-signout"
                  onClick={() => void auth.signOut()}
                  disabled={auth.signingOut}
                >
                  {auth.signingOut ? "Signing out…" : "Sign out"}
                </button>
              )}
            </>
          )}
          {isAdmin && ADMIN_LINKS.map((l) => {
            const active = isAdminActive(l.href, pathname);
            return (
              <Link key={l.href + l.label} href={l.href} prefetch
                aria-current={active ? "page" : undefined}
                className={active ? "active" : undefined}>
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
