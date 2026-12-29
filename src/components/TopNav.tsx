"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Invitation" },
  { href: "/order", label: "Order" },
  { href: "/#get-paid", label: "Get paid" },
  { href: "/admin#door", label: "Door" },
  { href: "/admin#make-invitations", label: "Make invitations" },
  { href: "/admin", label: "Admin" },
];

export default function TopNav() {
  const pathname = usePathname() || "/";
  return (
    <header className="topnav">
      <Link href="/" className="brand" aria-label="Meher Invitations home">
        <span className="brand-arch" aria-hidden="true" />
        <span>Meher Invitations</span>
      </Link>
      <nav className="topnav-links" aria-label="Main">
        {LINKS.map((l) => {
          const active =
            l.href === "/"
              ? pathname === "/" || pathname.startsWith("/invite")
              : pathname === l.href.split("#")[0] && !l.href.includes("#");
          return (
            <Link key={l.href + l.label} href={l.href} className={active ? "active" : undefined}>
              {l.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
