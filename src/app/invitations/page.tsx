"use client";
import { InvitationFinder, WeddingCards, WeddingCardsSkeleton, useWeddings } from "@/components/WeddingInvitations";

/** Invitation page: only the invitations. Nothing else. */
export default function InvitationsPage() {
  const { allWeddings, loaded, error, now } = useWeddings();

  return (
    <main>
      <section className="section invitations-section">
        <div className="wrap-wide">
          <div className="center">
            <p className="eyebrow center-eyebrow">Invitations</p>
            <h1 className="h2">Wedding <em>invitations</em></h1>
            <p className="lede">Tap a wedding to see its invitation.</p>
          </div>

          {error && <p className="error center" style={{ marginTop: 28 }}>{error}</p>}

          {!loaded ? (
            <div style={{ marginTop: 28 }}><WeddingCardsSkeleton /></div>
          ) : allWeddings.length === 0 ? (
            <p className="center muted" style={{ marginTop: 28 }}>No weddings yet. Please check back soon.</p>
          ) : (
            <WeddingCards weddings={allWeddings} now={now} />
          )}

          <InvitationFinder variant="small" />
        </div>
      </section>
    </main>
  );
}
