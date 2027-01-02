"use client";
import { useAuth } from "./AuthProvider";
import { RingsIcon } from "./Artwork";

/**
 * The admin gate card (§11.5). It lives only on the typed admin
 * addresses (/admin, /door, /payments) — never on a public page.
 * Google sign-in only — no password field, no email field, no
 * create account. Fixed minimum height so checking → gate → admin
 * never shifts layout.
 */
export function GateCardSkeleton() {
  return (
    <section className="card gate-card" aria-label="Checking sign-in" aria-busy="true">
      <div className="gate-rings" aria-hidden="true"><RingsIcon size={30} /></div>
      <div className="skeleton skeleton-line" style={{ width: "55%", margin: "10px auto" }} aria-hidden="true" />
      <div className="skeleton skeleton-line" style={{ width: "85%", margin: "10px auto" }} aria-hidden="true" />
      <div className="skeleton skeleton-line short" style={{ margin: "10px auto" }} aria-hidden="true" />
      <div className="skeleton" style={{ width: 220, height: 50, borderRadius: 999, margin: "18px auto 6px" }} aria-hidden="true" />
      <p className="center muted" role="status">Checking sign-in…</p>
      <noscript>
        <p className="muted gate-small">
          Admin sign-in needs JavaScript turned on. Guests can still open the personal
          invitation link we sent them.
        </p>
      </noscript>
    </section>
  );
}

export default function GateCard({
  returnTo,
  heading = "Admin sign in",
  line = "Sign in with Google to open your weddings, the door and payments. Only approved admin emails can enter.",
}: {
  returnTo: string;
  heading?: string;
  line?: string;
}) {
  const auth = useAuth();
  const { status } = auth;

  if (status === "checking" || status === "verifying") {
    if (auth.checkError) {
      return (
        <section className="card gate-card center" id="admin-sign-in" aria-label="Admin sign in">
          <div className="gate-rings" aria-hidden="true"><RingsIcon size={30} /></div>
          <h2>{heading}</h2>
          <p className="error" role="alert">{auth.checkError}</p>
          {auth.notice && <p className="error" role="alert">{auth.notice}</p>}
          <p>
            <button className="btn" onClick={auth.retryCheck}>Try again</button>
          </p>
          <p className="muted gate-small">
            Guests: open the personal link we sent you — you do not need to sign in.
          </p>
        </section>
      );
    }
    return <GateCardSkeleton />;
  }

  // Verified admin: the page itself renders; no card.
  if (status === "admin") return null;

  if (status === "not-admin") {
    return (
      <section className="card gate-card center" id="admin-sign-in" aria-label="Admin sign in">
        <div className="gate-rings" aria-hidden="true"><RingsIcon size={30} /></div>
        <h2>{heading}</h2>
        {auth.email && <p className="muted gate-email">{auth.email}</p>}
        <p className="error" role="alert">This email is not an admin.</p>
        {auth.notice && <p className="error" role="alert">{auth.notice}</p>}
        <p className="muted">Sign out and sign in with the admin Google account.</p>
        <p>
          <button className="btn" onClick={() => void auth.signOut()} disabled={auth.signingOut}>
            {auth.signingOut ? "Signing out…" : "Sign out"}
          </button>
        </p>
        <p className="muted gate-small">
          Guests: open the personal link we sent you — you do not need to sign in.
        </p>
      </section>
    );
  }

  // signed-out
  return (
    <section className="card gate-card center" id="admin-sign-in" aria-label="Admin sign in">
      <div className="gate-rings" aria-hidden="true"><RingsIcon size={30} /></div>
      <h2>{heading}</h2>
      <p className="muted">{line}</p>
      {auth.checkError && <p className="error" role="alert">{auth.checkError}</p>}
      {auth.notice && <p className="error" role="alert">{auth.notice}</p>}
      <p>
        <button
          className="btn"
          onClick={() => void auth.signIn(returnTo)}
          disabled={auth.signingIn}
        >
          {auth.signingIn ? "Opening Google…" : "Sign in with Google"}
        </button>
      </p>
      {auth.checkError && (
        <p>
          <button className="btn btn-ghost btn-small" onClick={auth.retryCheck}>Try again</button>
        </p>
      )}
      <p className="muted gate-small">
        Guests: open the personal link we sent you — you do not need to sign in.
      </p>
      <noscript>
        <p className="muted gate-small">
          Admin sign-in needs JavaScript turned on. Guests can still open the personal
          invitation link we sent them.
        </p>
      </noscript>
    </section>
  );
}
