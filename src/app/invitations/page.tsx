"use client";
import { InvitationFinder, WeddingCards, WeddingCardsSkeleton, useWeddings } from "@/components/WeddingInvitations";
import GateCard, { GateCardSkeleton } from "@/components/GateCard";
import { useAuth } from "@/components/AuthProvider";

/**
 * Invitations page (§9.5): admin sees the invitations-only page (§1);
 * public/guest/not-admin see the gate + link finder — no wedding
 * cards, names or dates, and no weddings request fires.
 */
export default function InvitationsPage() {
  const auth = useAuth();
  const { allWeddings, loaded, error, now } = useWeddings();
  const checking = auth.status === "checking" || auth.status === "verifying";
  const isAdmin = auth.status === "admin";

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
                : "Guests: open the personal link we sent you. Admin signs in below."}
            </p>
          </div>

          {checking && (
            <div className="gate-wrap">
              {auth.checkError ? <GateCard returnTo="/invitations" /> : <GateCardSkeleton />}
            </div>
          )}

          {!checking && !isAdmin && (
            <div className="gate-wrap">
              <GateCard returnTo="/invitations" />
            </div>
          )}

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
