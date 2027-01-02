"use client";
import { InvitationFinder, WeddingCards, WeddingCardsSkeleton, useWeddings } from "@/components/WeddingInvitations";
import { useAuth } from "@/components/AuthProvider";

/**
 * Invitations page (§11.5): signed-in admin sees the invitations-only
 * page (§1). Anyone else who types this address sees only the page
 * head, the guests line and the link finder — no gate card, nothing
 * naming Admin or sign-in, zero wedding cards/names/dates, and no
 * weddings request fires. Admin reaches it from the admin nav after
 * signing in at the typed admin address.
 */
export default function InvitationsPage() {
  const auth = useAuth();
  const isAdmin = auth.status === "admin";
  const { allWeddings, loaded, error, now } = useWeddings({ enabled: isAdmin });

  return (
    <main>
      <section className="section invitations-section">
        <div className="wrap-wide">
          <div className="center">
            <p className="eyebrow center-eyebrow">Invitations</p>
            <h1 className="h2">Wedding <em>invitations</em></h1>
            <p className="lede">
              {isAdmin
                ? "Tap a wedding to see its invitation."
                : "Guests: open the personal link we sent you."}
            </p>
          </div>

          {isAdmin && (
            <>
              <p className="center muted">
                {auth.email}{" "}
                <button
                  className="btn btn-ghost btn-small"
                  onClick={() => void auth.signOut()}
                  disabled={auth.signingOut}
                >
                  {auth.signingOut ? "Signing out…" : "Sign out"}
                </button>
              </p>
              {error && <p className="error center" style={{ marginTop: 28 }} role="alert">{error}</p>}
              {!loaded ? (
                <div style={{ marginTop: 28 }}><WeddingCardsSkeleton /></div>
              ) : allWeddings.length === 0 && !error ? (
                <p className="center muted" style={{ marginTop: 28 }}>No weddings yet. Please check back soon.</p>
              ) : (
                <WeddingCards weddings={allWeddings} now={now} />
              )}
            </>
          )}

          <InvitationFinder variant="small" />
        </div>
      </section>
    </main>
  );
}
