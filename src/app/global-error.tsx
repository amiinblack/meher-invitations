"use client";
import { SITE_NAME } from "@/lib/brand";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "Georgia, serif", background: "#fff", color: "#0b3d24" }}>
        <main style={{ maxWidth: 640, margin: "0 auto", padding: "64px 20px", textAlign: "center" }}>
          <p style={{ letterSpacing: "0.3em", textTransform: "uppercase", color: "#0b6b3a", fontWeight: 700, fontSize: 12 }}>
            {SITE_NAME}
          </p>
          <h1 style={{ fontWeight: 600 }}>Something went wrong</h1>
          <p style={{ color: "#5f7268", lineHeight: 1.6 }}>
            Please try again. Your invitation and your payment are safe —
            payment secure, no one leaves until paid.
          </p>
          <p>
            <button
              onClick={() => reset()}
              style={{ background: "#0b6b3a", color: "#fff", border: "1px solid #0b6b3a", borderRadius: 999, padding: "13px 28px", fontSize: 16, cursor: "pointer" }}
            >
              Try again
            </button>
          </p>
        </main>
      </body>
    </html>
  );
}
