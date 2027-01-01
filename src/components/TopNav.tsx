"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RingsIcon } from "./Artwork";
import { useAuth } from "./AuthProvider";
import { SITE_NAME, SITE_SUBLINE } from "@/lib/brand";

/**
 * Navigation depends on who is looking (§9.3). Admin links are never
 * shown to the public or guests; a guest is never one tap from the
 * wedding list or admin screens.
 */
/**
 * Public nav (§10.4 as amended by §10.9): one row at every width.
 * Invitations/Designs join the row on wider screens; on mobile
 * (≤860px) only Order + Sign in show, and the content pages are
 * reached via footer, homepage sections and breadcrumbs.
 */
const PUBLIC_LINKS = [
  { href: "/somali-meher-invitations", label: "Invitations", wideOnly: true },
  { href: "/meher-invitation-designs", label: "Designs", wideOnly: true },
  { href: "/order", label: "Order", wideOnly: false },
];

const ADMIN_LINKS = [
  { href: "/invitations", label: "Invitation" },
  { href: "/order", label: "Order" },
  { href: "/door", label: "Door" },
  { href: "/payments", label: "Payments", admin: true },
  { href: "/admin#make-invitations", label: "Make invitations", admin: true },
  { href: "/admin", label: "Admin", admin: true },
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

function isActive(href: string, pathname: string) {
  if (href === "/invitations") return pathname === "/invitations";
  if (href === "/order") return pathname === "/order";
  if (href === "/door") return pathname === "/door";
  if (href === "/payments") return pathname === "/payments";
  if (href === "/admin") return pathname === "/admin";
  return false;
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

  // Active pill glides to the current link instead of jumping.
  useEffect(() => {
    const measure = () => {
      const nav = navRef.current;
      const active = nav?.querySelector<HTMLElement>("a.active");
      if (!nav || !active) { setPill(null); return; }
      setPill({ x: active.offsetLeft, w: active.offsetWidth });
    };
    measure();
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

  const checking = auth.status === "checking" || auth.status === "verifying";

  return (
    <header className={`topnav${scrolled ? " scrolled" : ""}${auth.status === "admin" ? " topnav-admin" : ""}`}>
      <div className="topnav-inner">
        <Brand />
        <nav className="topnav-links" aria-label="Main" ref={navRef}>
          {pill && auth.status === "admin" && (
            <span className="nav-pill" aria-hidden="true"
              style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} />
          )}
          {checking && (
            <span className="nav-skeletons" aria-hidden="true">
              <span className="skeleton nav-skeleton nav-wide-only" style={{ width: 118 }} />
              <span className="skeleton nav-skeleton nav-wide-only" style={{ width: 96 }} />
              <span className="skeleton nav-skeleton" style={{ width: 84 }} />
              <span className="skeleton nav-skeleton" style={{ width: 104 }} />
            </span>
          )}
          {!checking && auth.status !== "admin" && (
            <>
              {PUBLIC_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  prefetch
                  aria-current={pathname === l.href ? "page" : undefined}
                  className={[
                    pathname === l.href ? "active-static" : "",
                    l.wideOnly ? "nav-wide-only" : "",
                  ].filter(Boolean).join(" ") || undefined}
                >
                  {l.label}
                </Link>
              ))}
              {auth.status === "not-admin" ? (
                <button
                  type="button"
                  className="nav-signin"
                  onClick={() => void auth.signOut()}
                  disabled={auth.signingOut}
                >
                  {auth.signingOut ? "Signing out…" : "Sign out"}
                </button>
              ) : (
                <button
                  type="button"
                  className="nav-signin"
                  onClick={() => void auth.signIn(pathname)}
                  disabled={auth.signingIn}
                >
                  {auth.signingIn ? "Opening Google…" : "Sign in"}
                </button>
              )}
            </>
          )}
          {auth.status === "admin" && ADMIN_LINKS.map((l) => {
            const active = isActive(l.href, pathname);
            return (
              <Link key={l.href + l.label} href={l.href} prefetch
                aria-current={active ? "page" : undefined}
                className={[active ? "active" : "", l.admin ? "nav-admin" : ""].filter(Boolean).join(" ") || undefined}>
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
