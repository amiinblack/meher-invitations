import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Something Went Wrong",
  description: "Payment secure — no one leaves until paid.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="wrap center">
      <section className="page-head">
        <p className="eyebrow">{SITE_NAME}</p>
        <h1>Something went <em>wrong</em></h1>
        <p className="muted">
          This page could not be found. Your invitation and your payment are safe —
          payment secure, no one leaves until paid. Guests: please open the personal
          link we sent you.
        </p>
        <p className="hero-actions" style={{ justifyContent: "center" }}>
          <Link className="btn" href="/">Back home</Link>
          <Link className="btn btn-ghost" href="/order">Order for your meher</Link>
        </p>
      </section>
    </main>
  );
}
