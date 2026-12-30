"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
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

export default function TopNav() {
  const pathname = usePathname() || "/";
  return (
    <header className="topnav">
      <div className="topnav-inner">
        <Brand />
        <nav className="topnav-links" aria-label="Main">
          {LINKS.map((l) => {
            const active =
              l.href === "/invitations"
                ? pathname === "/invitations" || pathname.startsWith("/invite/")
                : l.href === "/order"
                  ? pathname === "/order"
                  : l.href === "/door"
                    ? pathname === "/door"
                    : l.href === "/payments"
                      ? pathname === "/payments"
                      : l.href === "/admin"
                      ? pathname === "/admin"
                      : false;
            return (
              <Link
                key={l.href + l.label}
                href={l.href}
                className={[active ? "active" : "", l.admin ? "nav-admin" : ""].filter(Boolean).join(" ") || undefined}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
