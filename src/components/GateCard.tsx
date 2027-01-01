"use client";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { RingsIcon } from "./Artwork";

/**
 * The admin gate card (§9.4/§9.5/§9.6). One component, every gate
 * surface: homepage, /invitations, Admin, Door, Payments. Google
 * sign-in only — no password field, no email field, no create account.
 * Fixed minimum height so checking → gate → admin never shifts layout.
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
  showAdminCard = false,
}: {
  returnTo: string;
  heading?: string;
  line?: string;
  /** Homepage: verified admin sees Welcome back + shortcuts instead. */
  showAdminCard?: boolean;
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

  if (status === "admin") {
    if (!showAdminCard) return null;
    return (
      <section className="card gate-card center" id="admin-sign-in" aria-label="Admin">
        <div className="gate-rings" aria-hidden="true"><RingsIcon size={30} /></div>
        <h2>Welcome back</h2>
        <p className="muted gate-email">{auth.email}</p>
        <div className="gate-actions">
          <Link className="btn" href="/admin">Admin</Link>
          <Link className="btn btn-ghost" href="/door">Door</Link>
          <Link className="btn btn-ghost" href="/payments">Payments</Link>
          <Link className="btn btn-ghost" href="/admin#make-invitations">Make invitations</Link>
        </div>
        <p>
          <button className="btn btn-ghost btn-small" onClick={() => void auth.signOut()} disabled={auth.signingOut}>
            {auth.signingOut ? "Signing out…" : "Sign out"}
          </button>
        </p>
      </section>
    );
  }

  if (status === "not-admin") {
    return (
      <section className="card gate-card center" id="admin-sign-in" aria-label="Admin sign in">
        <div className="gate-rings" aria-hidden="true"><RingsIcon size={30} /></div>
        <h2>{heading}</h2>
        {auth.email && <p className="muted gate-email">{auth.email}</p>}
        <p className="error" role="alert">This email is not an admin.</p>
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
