"use client";
import { SITE_NAME } from "@/lib/brand";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="wrap center">
      <section className="page-head">
        <p className="eyebrow">{SITE_NAME}</p>
        <h1>Something went <em>wrong</em></h1>
        <p className="muted">
          Please try again. Your invitation and your payment are safe —
          payment secure, no one leaves until paid.
        </p>
        <p>
          <button className="btn" onClick={() => reset()}>Try again</button>{" "}
          <a className="btn btn-ghost" href="/">Back home</a>
        </p>
      </section>
    </main>
  );
}
