"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { browserClient } from "@/lib/supabase";
import { Icon } from "@/components/Artwork";
import { dedupeWeddings, fmtDateSafe, safeTime } from "@/lib/wedding-shared";
import { fetchJson } from "@/lib/http";

const FIVE_MINUTES = 5 * 60;

function fmtClock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(sec).padStart(2, "0")}`;
}
function fmtTime(iso: string) {
  return fmtDateSafe(iso, {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit", second: "2-digit",
  });
}
function money(cents: any) {
  return `$${((Number(cents) || 0) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

type Filter = "waiting" | "late" | "paid" | "all";

function payoutState(p: any, at: number = Date.now()) {
  const created = safeTime(p.created_at);
  const elapsed = created === null ? 0 : Math.max(0, (at - created) / 1000);
  if (p.status === "paid") return { kind: "paid" as const, elapsed, left: 0, lateBy: 0 };
  if (elapsed > FIVE_MINUTES) return { kind: "late" as const, elapsed, left: 0, lateBy: elapsed - FIVE_MINUTES };
  if (FIVE_MINUTES - elapsed <= 120) return { kind: "getting-late" as const, elapsed, left: FIVE_MINUTES - elapsed, lateBy: 0 };
  return { kind: "waiting" as const, elapsed, left: FIVE_MINUTES - elapsed, lateBy: 0 };
}

function useNowTick(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

/**
 * Payments page (admin only): who has requested, who is still waiting,
 * who is getting late against the 5-minute promise, and Mark paid.
 * The site records requests — you send each guest's money yourself,
 * then mark them paid here. No one leaves until paid.
 */
export default function PaymentsPage() {
  const [session, setSession] = useState<any>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [weddings, setWeddings] = useState<any[]>([]);
  const [selected, setSelected] = useState<string>("all");
  const [payouts, setPayouts] = useState<any[]>([]);
  const [loaded, setLoaded] = useState(false);
  // True only after a payout list really loaded. A failed load must
  // never render "No one is waiting — every guest has been paid."
  const [loadedOk, setLoadedOk] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("waiting");
  const [signingIn, setSigningIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const payoutsSeq = useRef(0);
  const selectedRef = useRef("all");
  const [confirmId, setConfirmId] = useState<string>("");
  const [busyId, setBusyId] = useState<string>("");
  const [msg, setMsg] = useState("");
  const [copiedId, setCopiedId] = useState<string>("");
  const sessionRef = useRef<any>(null);
  sessionRef.current = session;

  // Same Google sign-in pattern as Admin/Door.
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

  // Timers tick inside each payout card / summary only — the page
  // itself never re-renders every second.

  // Wedding selector: real weddings from the API (house four are seeded there).
  useEffect(() => {
    if (!session) return;
    (async () => {
      try {
        const res = await fetchJson("/api/weddings", undefined, "Could not load weddings. Please refresh.");
        if (!res.ok || !Array.isArray(res.data.weddings)) { setError("Could not load weddings. Please refresh."); return; }
        const list = dedupeWeddings(res.data.weddings);
        setWeddings(list);
        const saved = window.localStorage.getItem("payments-wedding-id") || "all";
        // A remembered id may be a duplicate row of a wedding now shown
        // under another row — resolve it to that wedding, don't lose it.
        const savedRow = saved === "all" ? null
          : list.find((w: any) => String(w.id) === saved)
            || list.find((w: any) => Array.isArray(w.duplicate_ids) && w.duplicate_ids.map(String).includes(saved));
        const initial = saved === "all" ? "all" : savedRow ? String(savedRow.id) : "all";
        window.localStorage.setItem("payments-wedding-id", initial);
        selectedRef.current = initial;
        setSelected(initial);
      } catch {
        setError("Could not load weddings. Please refresh.");
      }
    })();
  }, [session]);

  const loadPayouts = useCallback(async () => {
    const s = sessionRef.current;
    if (!s) return;
    const forSelected = selected;
    const seq = ++payoutsSeq.current;
    try {
      const qs = forSelected !== "all" ? `?wedding_id=${encodeURIComponent(forSelected)}` : "";
      const res = await fetchJson(`/api/admin/payouts${qs}`, {
        headers: { Authorization: `Bearer ${s.access_token}` },
      }, "Could not load payments. Please try again.");
      // Wedding switched (or a newer load started): this answer is stale.
      if (seq !== payoutsSeq.current || selectedRef.current !== forSelected) return;
      if (!res.ok || !Array.isArray(res.data.payouts)) {
        // Keep the previous list on screen; a failure is not "all paid".
        setError(res.status === 401 || res.status === 403
          ? "This Google account is not an approved admin. Sign out and sign in with the admin account."
          : res.error || "Could not load payments. Please try again.");
      } else {
        setError("");
        setPayouts(res.data.payouts);
        setLoadedOk(true);
      }
    } catch {
      if (seq !== payoutsSeq.current || selectedRef.current !== forSelected) return;
      setError("Network error — check your connection. The list keeps trying every 15 seconds.");
    } finally {
      if (seq === payoutsSeq.current && selectedRef.current === forSelected) setLoaded(true);
    }
  }, [selected]);

  // Load now, then auto-refresh every 15 seconds.
  useEffect(() => {
    if (!session) return;
    loadPayouts();
    const t = setInterval(loadPayouts, 15000);
    return () => clearInterval(t);
  }, [session, loadPayouts]);

  async function signIn() {
    if (signingIn) return;
    setSigningIn(true);
    const supabase = browserClient();
    if (!supabase) { setAuthError("Sign-in is not available right now. Please refresh and try again."); setSigningIn(false); return; }
    // Same redirect as Admin (the one approved in Supabase). After sign-in you
    // land in Admin; tap Payments above to come back here, still signed in.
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
    setPayouts([]);
    setLoaded(false);
    setLoadedOk(false);
    window.location.href = "/";
  }

  function stateOf(p: any, at: number = Date.now()) { return payoutState(p, at); }

  const summary = useMemo(() => {
    let waiting = 0, paid = 0;
    for (const p of payouts) {
      if (p.status === "paid") paid++; else waiting++;
    }
    return { waiting, paid };
  }, [payouts]);

  const visible = useMemo(() => {
    const waiting = payouts
      .filter((p) => p.status !== "paid")
      .sort((a, b) => (safeTime(a.created_at) ?? 0) - (safeTime(b.created_at) ?? 0));
    const paid = payouts
      .filter((p) => p.status === "paid")
      .sort((a, b) => (safeTime(b.paid_at || b.created_at) ?? 0) - (safeTime(a.paid_at || a.created_at) ?? 0));
    if (filter === "waiting") return waiting;
    if (filter === "late") return waiting.filter((p) => stateOf(p).kind === "late"); // refreshed on each 15s load
    if (filter === "paid") return paid;
    return [...waiting, ...paid];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payouts, filter]);

  async function markPaid(p: any, paid: boolean) {
    if (busyId) return;
    setBusyId(p.id);
    try {
      const res = await fetchJson(`/api/admin/payouts/${p.id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token || ""}`,
        },
        body: JSON.stringify({ paid }),
      }, "Not saved — please try again.");
      const d = res.data;
      if (!res.ok || d.payout?.status !== (paid ? "paid" : "requested")) {
        setMsg(`Not saved: ${res.error || "this payment was not updated. Please try again."}`);
      } else {
        setMsg(paid
          ? `${p.guest_name || p.holder_name} marked Paid — ${money(p.amount_cents)} to ${p.phone}.`
          : `${p.guest_name || p.holder_name} moved back to waiting.`);
        setConfirmId("");
        await loadPayouts();
      }
    } catch {
      setMsg("Network error — check your connection and try again.");
    } finally {
      setBusyId("");
    }
  }

  async function copyNumber(p: any) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
      await navigator.clipboard.writeText(p.phone);
      setCopiedId(p.id);
      setMsg("Number copied.");
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      setMsg("Could not copy automatically — press and hold the number to copy it.");
    }
  }

  const FILTERS: { key: Filter; label: string }[] = [
    { key: "waiting", label: `Waiting (${summary.waiting})` },
    { key: "late", label: "Late" },
    { key: "paid", label: `Paid (${summary.paid})` },
    { key: "all", label: "All" },
  ];

  return (
    <main className="wrap">
      <section className="page-head">
        <p className="eyebrow">Payments</p>
        <h1>Every guest paid <em>in five minutes</em></h1>
        <p className="muted">
          The family holds the money safely until we pay the guests ourselves. No one leaves until paid.
        </p>
      </section>

      {!authLoaded && <p className="center muted">Loading…</p>}

      {authLoaded && !session && (
        <section className="card center">
          <h3>Sign in to see payments</h3>
          <p className="muted">
            Sign in with Google. Only approved admin emails can see payment requests.
            After sign-in you land in Admin — tap <b>Payments</b> above to come back here.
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
          {msg && <p className="admin-msg" role="status">{msg}</p>}
          {error && <p className="error center" role="alert">{error}</p>}

          <label htmlFor="payments-wedding">Wedding</label>
          <select
            id="payments-wedding"
            value={selected}
            onChange={(e) => {
              payoutsSeq.current++; // in-flight answer for old wedding is stale
              selectedRef.current = e.target.value;
              setSelected(e.target.value);
              window.localStorage.setItem("payments-wedding-id", e.target.value);
              setPayouts([]); // old wedding's payouts/stats never linger
              setError("");
              setConfirmId("");
              setLoaded(false);
              setLoadedOk(false);
            }}
          >
            <option value="all">All weddings</option>
            {weddings.map((w) => (
              <option key={w.id} value={w.id}>
                {w.bride_name} &amp; {w.groom_name} — {fmtDateSafe(w.starts_at, { day: "numeric", month: "long", year: "numeric" })}{w.venue ? ` · ${w.venue}` : ""}
              </option>
            ))}
          </select>

          {!loaded || !loadedOk ? (
            <section className="stats-row payments-stats" aria-label="Loading payment summary" aria-busy="true">
              {[0,1,2,3].map((i) => (
                <div className="stat" key={i} aria-hidden="true">
                  <div className="skeleton skeleton-line" style={{ width: "45%", height: 30, margin: "0 auto 8px" }} />
                  <div className="skeleton skeleton-line short" style={{ margin: "0 auto" }} />
                </div>
              ))}
            </section>
          ) : (
            <PaymentsSummary payouts={payouts} />
          )}

          <div className="payments-filters" role="group" aria-label="Filter payment requests">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                className={filter === f.key ? "btn btn-small" : "btn btn-ghost btn-small"}
                onClick={() => setFilter(f.key)}
                aria-pressed={filter === f.key}
              >
                {f.label}
              </button>
            ))}
            <button className="btn btn-ghost btn-small" disabled={refreshing}
              onClick={async () => { if (refreshing) return; setRefreshing(true); try { await loadPayouts(); } finally { setRefreshing(false); } }}>
              {refreshing ? "Refreshing…" : "Refresh now"}
            </button>
          </div>

          {!loaded && (
            <div aria-label="Loading payments" aria-busy="true">
              {[0,1].map((i) => (
                <article className="card payout-card" key={i} aria-hidden="true">
                  <div className="payout-top">
                    <div style={{ flex: 1 }}>
                      <div className="skeleton skeleton-line" style={{ width: "45%", height: 26 }} />
                      <div className="skeleton skeleton-line short" style={{ marginTop: 10 }} />
                    </div>
                    <div className="skeleton skeleton-line" style={{ width: 90, height: 34 }} />
                  </div>
                  <div className="skeleton" style={{ height: 64, borderRadius: 16, margin: "14px 0" }} />
                  <div className="skeleton skeleton-line" style={{ width: "65%" }} />
                  <div className="skeleton" style={{ height: 54, borderRadius: 999, marginTop: 18 }} />
                </article>
              ))}
              <p className="center muted">Loading payments…</p>
            </div>
          )}

          {loaded && loadedOk && !error && visible.length === 0 && (
            <section className="card center">
              <p className="muted">
                {filter === "waiting" && "No one is waiting. Every guest who asked has been paid."}
                {filter === "late" && "No late requests. The five-minute rule is holding."}
                {filter === "paid" && "No one paid yet. When you send a guest their money and mark them paid, they will show here."}
                {filter === "all" && "No payment requests yet. When guests request their sooryo, each request appears here with its five-minute timer."}
              </p>
            </section>
          )}

          {visible.map((p) => {
            const st = stateOf(p);
            const tookSeconds = safeTime(p.paid_at) !== null && safeTime(p.created_at) !== null
              ? Math.max(0, ((safeTime(p.paid_at) as number) - (safeTime(p.created_at) as number)) / 1000)
              : 0;
            return (
              <article key={p.id} className={`card payout-card payout-${st.kind}`}>
                <div className="payout-top">
                  <div>
                    <b className="payout-name">{p.guest_name || p.holder_name}</b>
                    <div className="muted">
                      {p.wedding_label}{p.wedding_venue ? ` · ${p.wedding_venue}` : ""}
                      {p.guest_code ? ` · code ${p.guest_code}` : ""}
                    </div>
                  </div>
                  <div>
                    <div className="payout-amount">{money(p.amount_cents)}</div>
                    <PayoutPill p={p} tookSeconds={tookSeconds} />
                  </div>
                </div>

                <PayoutTimer p={p} tookSeconds={tookSeconds} />

                <p className="payout-details">
                  <b>{p.payment_type}</b> · holder {p.holder_name}<br />
                  <span className="payout-phone">{p.phone}</span>{" "}
                  <button className="btn btn-ghost btn-small" onClick={() => copyNumber(p)}>
                    {copiedId === p.id ? "Copied" : "Copy number"}
                  </button>
                  <br />
                  <span className="muted">
                    Requested {fmtTime(p.created_at)}
                    {p.paid_at ? ` · Paid ${fmtTime(p.paid_at)}` : ""}
                  </span>
                </p>

                {p.status !== "paid" ? (
                  confirmId === p.id ? (
                    <div className="payout-confirm">
                      <p>You sent {money(p.amount_cents)} to {p.phone}?</p>
                      <p>
                        <button className="btn" disabled={busyId === p.id} onClick={() => markPaid(p, true)}>
                          {busyId === p.id ? "Saving…" : "Yes, paid"}
                        </button>{" "}
                        <button className="btn btn-ghost" disabled={busyId === p.id} onClick={() => setConfirmId("")}>
                          Not yet
                        </button>
                      </p>
                    </div>
                  ) : (
                    <p style={{ marginBottom: 0 }}>
                      <button className="btn payout-mark-paid" onClick={() => setConfirmId(p.id)}>
                        Mark paid
                      </button>
                    </p>
                  )
                ) : (
                  <p style={{ marginBottom: 0 }}>
                    <span className="badge badge-filled">Paid</span>{" "}
                    <button className="btn btn-ghost btn-small" disabled={busyId === p.id} onClick={() => markPaid(p, false)}>
                      Undo Paid
                    </button>
                  </p>
                )}
              </article>
            );
          })}

          <p className="center muted">
            Payment secure — the family holds the money safely until we pay every guest.
            No one leaves with 2 people&apos;s money.
          </p>
        </>
      )}
    </main>
  );
}

/** Summary ticks on its own — urgent count stays live, page does not. */
function PaymentsSummary({ payouts }: { payouts: any[] }) {
  const now = useNowTick(payouts.some((p) => p.status !== "paid"));
  let waiting = 0, urgent = 0, paid = 0, waitingCents = 0;
  for (const p of payouts) {
    const st = payoutState(p, now);
    if (st.kind === "paid") paid++;
    else {
      waiting++;
      waitingCents += p.amount_cents || 0;
      if (st.kind === "late" || st.kind === "getting-late") urgent++;
    }
  }
  return (
    <section className="stats-row payments-stats" aria-label="Payment summary">
      <div className="stat"><b>{waiting}</b><span>Waiting</span></div>
      <div className="stat"><b>{urgent}</b><span>Getting late / Late</span></div>
      <div className="stat"><b>{paid}</b><span>Paid</span></div>
      <div className="stat"><b>{money(waitingCents)}</b><span>Amount waiting</span></div>
    </section>
  );
}

function PayoutPill({ p, tookSeconds }: { p: any; tookSeconds: number }) {
  const now = useNowTick(p.status !== "paid");
  const st = payoutState(p, now);
  return (
    <span className={`badge payout-pill payout-pill-${st.kind}`}>
      {st.kind === "waiting" && "Waiting"}
      {st.kind === "getting-late" && "Getting late"}
      {st.kind === "late" && `LATE by ${fmtClock(st.lateBy)}`}
      {st.kind === "paid" && (tookSeconds > FIVE_MINUTES ? "Paid late" : "Paid")}
    </span>
  );
}

/** Only these digits re-render every second. */
function PayoutTimer({ p, tookSeconds }: { p: any; tookSeconds: number }) {
  const now = useNowTick(p.status !== "paid");
  const st = payoutState(p, now);
  return (
    <div className="payout-timer" aria-label="Five minute timer">
      {st.kind === "waiting" && (
        <><b>{fmtClock(st.left)}</b> left · waiting {fmtClock(st.elapsed)}</>
      )}
      {st.kind === "getting-late" && (
        <><b>{fmtClock(st.left)}</b> left — getting late · waiting {fmtClock(st.elapsed)}</>
      )}
      {st.kind === "late" && (
        <><b>LATE by {fmtClock(st.lateBy)}</b> · waiting {fmtClock(st.elapsed)}</>
      )}
      {st.kind === "paid" && (
        <><Icon name="check" size={20} /> <b>{tookSeconds > FIVE_MINUTES ? `Paid late · paid in ${fmtClock(tookSeconds)}` : `Paid in ${fmtClock(tookSeconds)}`}</b>
          {p.paid_at ? ` · Paid ${fmtTime(p.paid_at)}` : ""}</>
      )}
    </div>
  );
}
