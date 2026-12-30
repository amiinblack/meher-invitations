"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { browserClient } from "@/lib/supabase";
import { Icon } from "@/components/Artwork";
import { dedupeWeddings, fmtDateSafe, safeTime } from "@/lib/wedding-shared";
import { fetchJson } from "@/lib/http";

type DoorResult =
  | { kind: "welcome"; name: string; partySize: number }
  | { kind: "checked-in"; name: string; partySize: number; at: string }
  | { kind: "already"; name: string; partySize: number; at: string }
  | { kind: "wrong-wedding" }
  | { kind: "blank" }
  | { kind: "not-found" }
  | { kind: "not-admin" }
  | { kind: "error"; message: string };

function fmtTime(iso: string) {
  return fmtDateSafe(iso, { hour: "numeric", minute: "2-digit" });
}

/** Door page: only door check-in. Admin sign-in, pick the wedding, scan/type the code. */
export default function DoorPage() {
  const [session, setSession] = useState<any>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [weddings, setWeddings] = useState<any[]>([]);
  const [weddingsError, setWeddingsError] = useState("");
  const [selected, setSelected] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyKind, setBusyKind] = useState<"" | "check" | "checkin">("");
  const [signingIn, setSigningIn] = useState(false);
  const [result, setResult] = useState<DoorResult | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  // Same Google sign-in pattern as Admin.
  const [authError, setAuthError] = useState("");
  useEffect(() => {
    const supabase = browserClient();
    if (!supabase) { setAuthError("Sign-in is not available right now. Please refresh and try again."); setAuthLoaded(true); return; }
    supabase.auth.getSession()
      .then(({ data }) => { setSession(data.session); setAuthLoaded(true); })
      .catch(() => { setAuthError("Could not check sign-in. Please refresh and try again."); setAuthLoaded(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); setAuthLoaded(true); });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Weddings come from the API with real ids (the four house weddings are
  // seeded there too), de-duplicated the same way as the homepage/Admin.
  useEffect(() => {
    if (!session) return;
    (async () => {
      try {
        const res = await fetchJson("/api/weddings", undefined, "Could not load weddings — check your connection and refresh.");
        if (!res.ok || !Array.isArray(res.data.weddings)) { setWeddingsError("Could not load weddings — check your connection and refresh."); return; }
        const list = dedupeWeddings(res.data.weddings);
        setWeddings(list);
        const saved = window.localStorage.getItem("door-wedding-id") || "";
        // A remembered id may be a duplicate row of a wedding now shown
        // under another row — resolve it to that wedding, don't lose it.
        const savedRow = list.find((w: any) => String(w.id) === saved)
          || list.find((w: any) => Array.isArray(w.duplicate_ids) && w.duplicate_ids.map(String).includes(saved));
        const upcoming = list.find((w: any) => (safeTime(w.starts_at) ?? 0) > Date.now());
        const initial = savedRow ? String(savedRow.id) : (upcoming?.id || list[0]?.id || "");
        if (initial) window.localStorage.setItem("door-wedding-id", initial);
        setSelected(initial);
      } catch {
        setWeddingsError("Could not load weddings — check your connection and refresh.");
      }
    })();
  }, [session]);

  async function signIn() {
    if (signingIn) return;
    setSigningIn(true);
    const supabase = browserClient();
    if (!supabase) { setAuthError("Sign-in is not available right now. Please refresh and try again."); setSigningIn(false); return; }
    // Same redirect as Admin (the one approved in Supabase). After sign-in you
    // land in Admin; tap Door above to come back here, still signed in.
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/admin` },
      });
      if (error) { setAuthError("Could not open Google sign-in. Please try again."); setSigningIn(false); }
    } catch {
      setAuthError("Could not open Google sign-in. Please try again.");
      setSigningIn(false);
    }
  }

  async function signOut() {
    const supabase = browserClient();
    try { await supabase?.auth.signOut(); } catch { /* still leave cleanly */ }
    setSession(null);
    setResult(null);
    setCode("");
    window.location.href = "/";
  }

  async function callDoor(checkin: boolean) {
    const res = await fetchJson("/api/door", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token || ""}`,
      },
      body: JSON.stringify({ wedding_id: selected, code: code.trim(), checkin }),
    }, "Something went wrong — try again.");
    return { status: res.status, ok: res.ok, d: res.data, error: res.error };
  }

  function toResult(status: number, d: any): DoorResult {
    // A guest in a failed response is not a welcome/check-in.
    if (status >= 200 && status < 300 && d.guest) {
      return d.guest.checked_in_at
        ? { kind: "already", name: d.guest.name, partySize: d.guest.party_size, at: d.guest.checked_in_at }
        : { kind: "welcome", name: d.guest.name, partySize: d.guest.party_size };
    }
    if (d.wrong_wedding) return { kind: "wrong-wedding" };
    if (status === 401 || status === 403) return { kind: "not-admin" };
    const msg = String(d.error || "");
    if (/blank/i.test(msg)) return { kind: "blank" };
    if (/not found/i.test(msg)) return { kind: "not-found" };
    return { kind: "error", message: msg || "Something went wrong — try again." };
  }

  async function check() {
    if (!selected || !code.trim() || busy) return;
    setBusy(true); setBusyKind("check");
    try {
      const { status, d, error } = await callDoor(false);
      setResult(status === 0 ? { kind: "error", message: error } : toResult(status, d));
    } catch {
      setResult({ kind: "error", message: "Network error — check your connection and try again." });
    } finally {
      setBusy(false); setBusyKind("");
    }
  }

  async function checkIn() {
    if (!selected || !code.trim() || busy) return;
    setBusy(true); setBusyKind("checkin");
    try {
      // Look first, so "already checked in" is told apart from checking in now.
      const first = await callDoor(false);
      const firstResult = toResult(first.status, first.d);
      if (firstResult.kind !== "welcome") { setResult(firstResult); return; }
      const { status, ok, d, error } = await callDoor(true);
      if (status === 0) {
        setResult({ kind: "error", message: error });
      } else if (ok && d.guest?.checked_in_at) {
        setResult({ kind: "checked-in", name: d.guest.name, partySize: d.guest.party_size, at: d.guest.checked_in_at });
        setCode("");
        codeRef.current?.focus();
      } else {
        setResult(toResult(status, d));
      }
    } catch {
      setResult({ kind: "error", message: "Network error — check your connection and try again." });
    } finally {
      setBusy(false); setBusyKind("");
    }
  }

  function nextGuest() {
    setResult(null);
    setCode("");
    codeRef.current?.focus();
  }

  const wedding = weddings.find((w) => w.id === selected);

  return (
    <main className="wrap">
      <section className="page-head">
        <p className="eyebrow">Door</p>
        <h1>Door <em>check-in</em></h1>
        <p className="muted">Welcome every guest in by name.</p>
      </section>

      {!authLoaded && (
        <section className="card door-panel" aria-label="Loading door" aria-busy="true">
          <div className="skeleton skeleton-line" style={{ width: "30%" }} />
          <div className="skeleton" style={{ height: 48, borderRadius: 12, margin: "10px 0 18px" }} />
          <div className="skeleton skeleton-line" style={{ width: "40%" }} />
          <div className="skeleton" style={{ height: 48, borderRadius: 12, margin: "10px 0 18px" }} />
          <div className="door-actions" aria-hidden="true">
            <div className="skeleton" style={{ flex: 1, height: 52, borderRadius: 999 }} />
            <div className="skeleton" style={{ flex: 1.4, height: 52, borderRadius: 999 }} />
          </div>
          <p className="center muted">Loading door…</p>
        </section>
      )}

      {authLoaded && !session && (
        <section className="card center">
          <h3>Sign in to open the door</h3>
          <p className="muted">
            Sign in with Google. Only approved admin emails can check guests in.
            After sign-in you land in Admin — tap <b>Door</b> above to come back here.
          </p>
          {authError && <p className="error" role="alert">{authError}</p>}
          <p><button className="btn" onClick={signIn} disabled={signingIn}>{signingIn ? "Opening Google…" : "Sign in with Google"}</button></p>
        </section>
      )}

      {authLoaded && session && (
        <>
          <p className="center muted">
            {session.user?.email}{" "}
            <button className="btn btn-ghost btn-small" onClick={signOut}>Sign out</button>
          </p>

          <section className="card door-panel">
            <label htmlFor="door-wedding">Wedding</label>
            {weddings.length === 0 && !weddingsError ? (
              <div aria-label="Loading weddings" aria-busy="true">
                <div className="skeleton" style={{ height: 48, borderRadius: 12, margin: "6px 0 14px" }} />
              </div>
            ) : weddings.length > 0 ? (
              <select
                id="door-wedding"
                value={selected}
                onChange={(e) => {
                  setSelected(e.target.value);
                  window.localStorage.setItem("door-wedding-id", e.target.value);
                  setResult(null);
                }}
              >
                {weddings.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.bride_name} &amp; {w.groom_name} — {fmtDateSafe(w.starts_at, { day: "numeric", month: "long", year: "numeric" })}{w.venue ? ` · ${w.venue}` : ""}
                  </option>
                ))}
              </select>
            ) : (
              <p className="muted">
                {weddingsError || "Loading weddings…"}{" "}
                {!weddingsError && <>No wedding yet? <Link href="/admin">Create one in Admin</Link>.</>}
              </p>
            )}

            <form onSubmit={(e) => { e.preventDefault(); check(); }}>
              <label htmlFor="door-code">Guest code or link</label>
              <input
                id="door-code"
                ref={codeRef}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Scan or paste the guest's code"
                autoComplete="off"
              />
              <div className="door-actions">
                <button className="btn btn-ghost" type="submit" disabled={busy || !selected || !code.trim()}>
                  {busyKind === "check" ? "Checking…" : "Check"}
                </button>
                <button className="btn" type="button" onClick={checkIn} disabled={busy || !selected || !code.trim()}>
                  {busyKind === "checkin" ? "Checking in…" : <><Icon name="door" size={19} /> Check in</>}
                </button>
              </div>
            </form>

            {result && (
              <div className={`door-result ${result.kind === "welcome" || result.kind === "checked-in" ? "ok" : result.kind === "already" || result.kind === "blank" ? "warn" : "bad"}`} role="status">
                {result.kind === "welcome" && (
                  <>
                    <p className="door-result-name">Welcome, {result.name}.</p>
                    <p>Party of {result.partySize} · {wedding ? `${wedding.bride_name} & ${wedding.groom_name}` : "this wedding"}</p>
                    <p className="muted">Not checked in yet</p>
                  </>
                )}
                {result.kind === "checked-in" && (
                  <>
                    <p className="door-result-name"><Icon name="check" size={26} /> Welcome, {result.name}.</p>
                    <p>Party of {result.partySize} · Checked in {fmtTime(result.at)}</p>
                  </>
                )}
                {result.kind === "already" && (
                  <>
                    <p className="door-result-name">{result.name}</p>
                    <p>Party of {result.partySize} · Already checked in at {fmtTime(result.at)}</p>
                  </>
                )}
                {result.kind === "wrong-wedding" && (
                  <>
                    <p>This invitation belongs to a different wedding — not valid at this door.</p>
                  </>
                )}
                {result.kind === "blank" && (
                  <>
                    <p>Blank invitation — guest must fill their name first.</p>
                  </>
                )}
                {result.kind === "not-found" && (
                  <>
                    <p>Invitation not found. Check the code and try again.</p>
                  </>
                )}
                {result.kind === "not-admin" && (
                  <>
                    <p>This email is not an admin.</p>
                  </>
                )}
                {result.kind === "error" && <p>{result.message}</p>}
                <p style={{ marginBottom: 0 }}>
                  <button className="btn btn-ghost btn-small" onClick={nextGuest}>Next guest</button>
                </p>
              </div>
            )}
          </section>

          <p className="center muted">
            Payment secure — no one leaves until paid, and no one leaves with 2 people&apos;s money.
          </p>
        </>
      )}
    </main>
  );
}
