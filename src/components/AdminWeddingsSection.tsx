"use client";
import { useAuth } from "./AuthProvider";
import { WeddingCards, WeddingCardsSkeleton, useWeddings } from "./WeddingInvitations";

/**
 * Weddings Coming Up — admin homepage only (§9.5). Renders nothing for
 * public/guest/checking viewers and fetches nothing before the server
 * verifies admin, so wedding data never reaches the public page,
 * its HTML, or its network traffic (§9.4).
 */
export default function AdminWeddingsSection() {
  const auth = useAuth();
  const { allWeddings, loaded, error, now } = useWeddings({
    enabled: auth.status === "admin",
  });

  if (auth.status !== "admin") return null;

  return (
    <section className="section" id="weddings">
      <div className="wrap-wide">
        <div className="center">
          <p className="eyebrow center-eyebrow">Weddings Coming Up</p>
          <h2 className="h2">Different weddings, <em>each one its own</em></h2>
          <p className="lede">
            Every wedding has its own guests, its own door and its own sooryo money. Your
            invitation opens only your wedding — payment secure, no one leaves until paid, and
            no one leaves with 2 people&apos;s money.
          </p>
        </div>

        {error && <p className="error center" style={{ marginTop: 28 }} role="alert">{error}</p>}

        {!loaded ? (
          <WeddingCardsSkeleton />
        ) : allWeddings.length === 0 && !error ? (
          <p className="center muted" style={{ marginTop: 28 }}>No weddings yet. Please check back soon.</p>
        ) : (
          <WeddingCards weddings={allWeddings} now={now} />
        )}
      </div>
    </section>
  );
}
