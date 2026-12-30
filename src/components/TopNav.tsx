"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RingsIcon } from "./Artwork";

const LINKS = [
  { href: "/invitations", label: "Invitation" },
  { href: "/order", label: "Order" },
  { href: "/door", label: "Door" },
  { href: "/payments", label: "Payments", admin: true },
  { href: "/admin#make-invitations", label: "Make invitations", admin: true },
  { href: "/admin", label: "Admin", admin: true },
];

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Meher and Wedding home">
      <span className="brand-tile" aria-hidden="true"><RingsIcon size={25} /></span>
      <span>
        <span className="brand-name">Meher &amp; Wedding</span>
        <span className="brand-sub">Invitation · Sooryo</span>
      </span>
    </Link>
  );
}

function isActive(href: string, pathname: string) {
  if (href === "/invitations") return pathname === "/invitations" || pathname.startsWith("/invite/");
  if (href === "/order") return pathname === "/order";
  if (href === "/door") return pathname === "/door";
  if (href === "/payments") return pathname === "/payments";
  if (href === "/admin") return pathname === "/admin";
  return false;
}

export default function TopNav() {
  const pathname = usePathname() || "/";
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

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
  }, [pathname]);

  return (
    <header className={`topnav${scrolled ? " scrolled" : ""}`}>
      <div className="topnav-inner">
        <Brand />
        <nav className="topnav-links" aria-label="Main" ref={navRef}>
          {pill && (
            <span className="nav-pill" aria-hidden="true"
              style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} />
          )}
          {LINKS.map((l) => {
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
