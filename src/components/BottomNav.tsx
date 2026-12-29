"use client";
import Link from "next/link";

export default function BottomNav({ onRoute }: { onRoute?: () => void }) {
  return (
    <nav className="bottom-nav">
      <Link href="/">Weddings</Link>
      <Link href="/order">Order</Link>
      {onRoute ? (
        <button type="button" onClick={onRoute}>How to get there</button>
      ) : (
        <Link href="/#weddings">Route</Link>
      )}
      <Link href="/admin">Admin</Link>
    </nav>
  );
}
