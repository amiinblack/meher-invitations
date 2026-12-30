"use client";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { browserClient } from "@/lib/supabase";
import { downloadInvitationPhoto, shareInvitationPhoto, INSET_ERROR_LINE } from "@/lib/invitation-photo";
import { PERMANENT_WEDDINGS, coupleKey, dedupeWeddings, weddingPhoto, couplePhoto, fmtDateSafe, safeTime } from "@/lib/wedding-shared";


const PERMANENT: any[] = PERMANENT_WEDDINGS.map((w) => ({
  ...w,
  id: `perm-${w.id}`,
  permanent: true,
  amount_per_person_cents: 2000,
  number_of_people: 100,
  guest_limit: 100,
  edit_lock_at: null,
  money_hidden: true,
  payment_open: false,
}));

function fmtDT(iso: any) {
  if (!iso || safeTime(iso) === null) return "Not set";
  return fmtDateSafe(iso);
}
function isoOrNull(v: any) {
  if (!v) return null;
  const t = new Date(v).getTime();
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}
function money(cents: any) { return `$${((Number(cents) || 0) / 100).toLocaleString()}`; }

export default function AdminPage() {
  const [session, setSession] = useState<any>(null);
  const [weddings, setWeddings] = useState<any[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [detail, setDetail] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [msg, setMsg] = useState("");
  const [newWedding, setNewWedding] = useState<any>({ amount: "20", people: "100" });
  const [guestForm, setGuestForm] = useState<any>({ count: "1" });
  const [doorCode, setDoorCode] = useState("");
  const [doorResult, setDoorResult] = useState("");
  const [newInvites, setNewInvites] = useState<any[]>([]);
  const [weddingsLoaded, setWeddingsLoaded] = useState(false);
  const [viewed, setViewed] = useState<any>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [formOpen, setFormOpen] = useState(false);
  const [payMsg, setPayMsg] = useState("");
  const [scheduleAt, setScheduleAt] = useState("");
  const [editForm, setEditForm] = useState<any>(null);
  // Each guest's own private two scans, generated from their unique token —
  // the same URLs the guest invite page encodes.
  const [qrMap, setQrMap] = useState<Record<string, { door: string; pay: string }>>({});
  const [enlargedQr, setEnlargedQr] = useState<any>(null);
  const [sharingId, setSharingId] = useState<string>("");

  const authHeaders = useCallback(() => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${session?.access_token || ""}`,
  }), [session]);

  const [authError, setAuthError] = useState("");
  useEffect(() => {
    const supabase = browserClient();
    if (!supabase) { setAuthError("Sign-in is not available right now. Please refresh and try again."); return; }
    supabase.auth.getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setAuthError("Could not check sign-in. Please refresh and try again."));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadWeddings = useCallback(async () => {
    try {
      const r = await fetch("/api/weddings");
      const d = await r.json().catch(() => ({}));
      if (d.error) { setMsg(`Could not load weddings: ${d.error}`); setWeddings([]); setWeddingsLoaded(true); return; }
      const list = dedupeWeddings(Array.isArray(d.weddings) ? d.weddings : []);
      setWeddings(list);
      setWeddingsLoaded(true);
      if (session) {
        const entries = await Promise.all(list.map(async (x: any) => {
          try {
            const rr = await fetch(`/api/admin/weddings/${x.id}`, { headers: { Authorization: `Bearer ${session.access_token}` } });
            const dd = await rr.json().catch(() => ({}));
            return [x.id, (dd.guests || []).length] as const;
          } catch { return [x.id, 0] as const; }
        }));
        setCounts(Object.fromEntries(entries));
      }
      if (!selected && list[0]?.id) setSelected(String(list[0].id));
    } catch {
      setMsg("Could not load weddings — check your connection and refresh.");
      setWeddingsLoaded(true);
    }
  }, [selected, session]);

  const loadDetail = useCallback(async () => {
    if (!selected || !session) return;
    try {
      const r = await fetch(`/api/admin/weddings/${selected}`, { headers: authHeaders() });
      const d = await r.json().catch(() => ({}));
      if (d.error) { setMsg(`Could not load this wedding: ${d.error}`); setDetail(null); }
      else { setDetail(d); setEditForm(null); }
    } catch {
      setMsg("Could not load this wedding — check your connection and try again.");
    }
  }, [selected, session, authHeaders]);

  const loadOrders = useCallback(async () => {
    if (!session) return;
    try {
      const r = await fetch("/api/orders", { headers: authHeaders() });
      const d = await r.json().catch(() => ({}));
      if (d.error) setMsg(`Could not load orders: ${d.error}`);
      else setOrders(Array.isArray(d.orders) ? d.orders : []);
    } catch {
      setMsg("Could not load orders — check your connection and try again.");
    }
  }, [session, authHeaders]);

  useEffect(() => { if (session) { loadWeddings(); loadOrders(); } }, [session]); // eslint-disable-line
  useEffect(() => { loadDetail(); }, [loadDetail]);
  useEffect(() => {
    if (detail && window.location.hash) {
      document.querySelector(window.location.hash)?.scrollIntoView({ behavior: "smooth" });
    }
  }, [detail?.wedding?.id]); // eslint-disable-line

  // Generate each guest's private Door + Get paid scans from their own token.
  useEffect(() => {
    const guests: any[] = detail?.guests || [];
    const missing = guests.filter((g) => g.token && !qrMap[g.token]);
    if (!missing.length) return;
    let cancelled = false;
    (async () => {
      const entries: Record<string, { door: string; pay: string }> = {};
      for (const g of missing) {
        const url = `${window.location.origin}/invite/${g.token}`;
        try {
          entries[g.token] = {
            door: await QRCode.toDataURL(url, { width: 320, margin: 1 }),
            pay: await QRCode.toDataURL(`${url}#get-paid`, { width: 320, margin: 1 }),
          };
        } catch { /* row shows a placeholder until scans are ready */ }
      }
      if (!cancelled && Object.keys(entries).length) {
        setQrMap((prev) => ({ ...prev, ...entries }));
      }
    })();
    return () => { cancelled = true; };
  }, [detail?.guests]); // eslint-disable-line

  async function signIn() {
    const supabase = browserClient();
    if (!supabase) { setAuthError("Sign-in is not available right now. Please refresh and try again."); return; }
    try {
      await supabase.auth.signInWithOAuth({
      provider: "google",
        options: { redirectTo: `${window.location.origin}/admin` },
      });
    } catch {
      setAuthError("Could not open Google sign-in. Please try again.");
    }
  }

  async function signOut() {
    const supabase = browserClient();
    try { await supabase?.auth.signOut(); } catch { /* still leave cleanly */ }
    setSession(null);
    setWeddings([]); setOrders([]); setDetail(null); setSelected("");
    window.location.href = "/";
  }

  async function api(url: string, method: string, body?: any) {
    try {
      const r = await fetch(url, { method, headers: authHeaders(), body: body ? JSON.stringify(body) : undefined });
      const d = await r.json().catch(() => ({}));
      if (d.error) setMsg(d.error);
      return d;
    } catch {
      setMsg("Network error — check your connection and try again.");
      return { error: "Network error" };
    }
  }

  async function setMoney(body: any, successText: string) {
    setPayMsg("Saving…");
    const d = await api(`/api/weddings/${selected}`, "PATCH", body);
    if (d.error) { setPayMsg(`Not saved: ${d.error}`); return; }
    await loadDetail();
    setPayMsg(successText);
    setMsg(successText);
  }

  async function createWedding(e: any) {
    e.preventDefault();
    const d = await api("/api/weddings", "POST", {
      ...newWedding,
      starts_at: isoOrNull(newWedding.starts_at),
      amount_per_person_cents: Math.round((Number(newWedding.amount) || 0) * 100),
      number_of_people: Number(newWedding.people) || 0,
      guest_limit: Number(newWedding.guest_limit) || 0,
      design_style: newWedding.design_style || undefined,
      design_photo_url: newWedding.design_photo_url || undefined,
      route_explanation: newWedding.route_explanation || undefined,
    });
    if (d.wedding) { setMsg("Wedding created — now add invitations below."); setSelected(d.wedding.id); setViewed(d.wedding); setFormOpen(false); loadWeddings(); }
  }

  async function upload(bucket: string, file: File, field: string) {
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("bucket", bucket);
      const r = await fetch("/api/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${session?.access_token || ""}` },
        body: fd,
      });
      const d = await r.json().catch(() => ({}));
      if (d.url) {
        await api(`/api/weddings/${selected}`, "PATCH", { [field]: d.url });
        setMsg("Photo saved."); loadDetail(); loadWeddings();
      } else setMsg(d.error || "Upload failed — please try again.");
    } catch {
      setMsg("Upload failed — check your connection and try again.");
    }
  }

  async function makeGuests(e: any) {
    e.preventDefault();
    const d = await api(`/api/admin/weddings/${selected}/guests`, "POST", {
      name: guestForm.name, phone: guestForm.phone, count: Number(guestForm.count) || 1,
    });
    if (d.guests) {
      setMsg(`${d.guests.length} invitation(s) made. Send each one below by WhatsApp or copy the link.`);
      setNewInvites(d.guests);
      loadDetail();
    }
  }

  async function door(checkin: boolean) {
    const d = await api("/api/door", "POST", { wedding_id: selected, code: doorCode.trim(), checkin });
    setDoorResult(d.error || (d.guest ? `${d.guest.name} — party of ${d.guest.party_size}${d.guest.checked_in_at ? " · checked in" : ""}` : "Invitation not found. Check the code and try again."));
    if (!d.error) loadDetail();
  }

  async function downloadCsv(type: string) {
    try {
      const r = await fetch(`/api/admin/weddings/${selected}/export?type=${type}`, { headers: authHeaders() });
      if (!r.ok) { const d = await r.json().catch(() => ({})); setMsg(d.error || "CSV download failed — please try again."); return; }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${type}.csv`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setMsg("CSV download failed — check your connection and try again.");
    }
  }

  if (!session) {
    return (
      <main className="wrap center">
        <section className="page-head"><p className="eyebrow">Admin</p><h1>Admin <em>sign in</em></h1>
        <p className="muted">Sign in with Google. Only approved admin emails can manage weddings.</p>
        {authError && <p className="error" role="alert">{authError}</p>}
        <p><button className="btn" onClick={signIn}>Sign in with Google</button></p></section>
      </main>
    );
  }

  const w = detail?.wedding;
  const payoutByGuest: Record<string, any> = {};
  (detail?.payouts || []).forEach((p: any) => { payoutByGuest[p.guest_id] = p; });
  const guests = (detail?.guests || []).filter((g: any) => {
    const q = search.toLowerCase();
    const match = !q || (g.name || "").toLowerCase().includes(q) || (g.phone || "").includes(q) || (g.code || "").toLowerCase().includes(q);
    const filled = !!(g.claimed && (g.name || "").trim() && (g.phone || "").trim());
    const pay = payoutByGuest[g.id];
    const status =
      filter === "all" ? true :
      filter === "filled" ? filled :
      filter === "notfilled" ? !filled :
      filter === "checked" ? !!g.checked_in_at :
      filter === "notchecked" ? !g.checked_in_at :
      filter === "waiting" ? !!pay && pay.status !== "paid" :
      filter === "paid" ? pay?.status === "paid" : true;
    return match && status;
  });
  const allGuests: any[] = detail?.guests || [];
  const paidCount = (detail?.payouts || []).filter((p: any) => p.status === "paid").length;
  const stats = {
    made: allGuests.length,
    claimed: allGuests.filter((g) => g.claimed && (g.name || "").trim() && (g.phone || "").trim()).length,
    notFilled: allGuests.filter((g) => !(g.claimed && (g.name || "").trim() && (g.phone || "").trim())).length,
    checkedIn: allGuests.filter((g) => g.checked_in_at).length,
    paid: paidCount,
    limit: w?.guest_limit || 0,
    spotsLeft: w?.guest_limit ? Math.max(0, w.guest_limit - allGuests.length) : null,
  };

  function inviteLink(g: any) {
    return `${window.location.origin}/invite/${g.token}`;
  }
  function inviteText(g: any) {
    const date = w ? fmtDT(w.starts_at) : "";
    return (
      `Assalamu alaikum${g.name ? " " + g.name : ""}! You are invited to the meher of ${w?.groom_name} & ${w?.bride_name} on ${date} at ${w?.venue || w?.location_text || ""}. ` +
      `Your personal invitation is here: ${inviteLink(g)} — open it to see your invitation photo, fill in your details, and keep your door pass safe. We look forward to welcoming you.`
    );
  }
  function whatsappLink(g: any) {
    const digits = (g.phone || "").replace(/\D/g, "");
    return digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(inviteText(g))}`
      : `https://wa.me/?text=${encodeURIComponent(inviteText(g))}`;
  }
  async function copyLink(g: any) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
      await navigator.clipboard.writeText(inviteLink(g));
      setMsg(`Invitation link copied${g.name ? " for " + g.name : ""}.`);
    } catch {
      setMsg("Could not copy automatically — press and hold the link above to copy it.");
    }
  }
  async function guestPhotoOpts(g: any, onInsetError?: () => void) {
    const url = inviteLink(g);
    const scans = qrMap[g.token] || {
      door: await QRCode.toDataURL(url, { width: 320, margin: 1 }).catch(() => ""),
      pay: await QRCode.toDataURL(`${url}#get-paid`, { width: 320, margin: 1 }).catch(() => ""),
    };
    return {
      onInsetError,
      designPhotoUrl: weddingPhoto(w),
      couplePhotoUrl: couplePhoto(w),
      groomName: w.groom_name,
      brideName: w.bride_name,
      startsAt: w.starts_at,
      venue: w.venue,
      dearName: g.claimed && g.name ? `Dear ${g.name}` : "Dear your name, you're invited",
      doorQr: scans.door,
      payQr: scans.pay,
      paymentOpen: w.payment_open,
      filename: `invitation-${(g.name || "blank").trim().replace(/\s+/g, "-")}-${w.groom_name}-${w.bride_name}.png`,
    };
  }
  async function downloadGuestPhoto(g: any) {
    if (!w) return;
    try {
      let insetFailed = false;
      await downloadInvitationPhoto(await guestPhotoOpts(g, () => { insetFailed = true; }));
      setMsg(insetFailed ? INSET_ERROR_LINE
        : `Invitation photo downloaded${g.name ? " for " + g.name : ""} — with their own two private scans.`);
    } catch (e: any) {
      setMsg(e?.message || "Could not download the invitation photo. Please try again.");
    }
  }
  /** Photo + private link to WhatsApp together — no selecting a photo from the phone. */
  async function shareGuestPhoto(g: any) {
    if (!w || sharingId) return;
    setSharingId(g.id);
    try {
      let insetFailed = false;
      const result = await shareInvitationPhoto({
        ...(await guestPhotoOpts(g, () => { insetFailed = true; })),
        text: inviteText(g),
        title: `${w.groom_name} & ${w.bride_name} — Meher Invitation`,
        whatsappUrl: whatsappLink(g),
      });
      // Never claim "sent" — the site cannot know. Cancel stays quiet too.
      if (insetFailed) setMsg(INSET_ERROR_LINE);
      else if (result === "fallback") {
        setMsg("Photo downloaded. In WhatsApp, attach the photo you just downloaded — the message and link are already written.");
      }
      // "cancelled": admin closed the share sheet — stay quiet.
    } catch (e: any) {
      setMsg("Could not make the photo this time. Try again, or use WhatsApp link only.");
    } finally {
      setSharingId("");
    }
  }
  async function guestAction(g: any, action: string) {
    const d = await api(`/api/admin/guests/${g.id}`, "POST", { action });
    if (!d.error) setMsg(`${action.replace("_", " ")} done${g.name ? " for " + g.name : ""}.`);
    loadDetail();
  }
  async function bulkGuestAction(action: string) {
    for (const g of allGuests) await api(`/api/admin/guests/${g.id}`, "POST", { action });
    setMsg(action === "lock" ? "All guest details locked." : "All guest details unlocked.");
    loadDetail();
  }
  async function deleteGuest(g: any) {
    if (!window.confirm(`Delete this invitation${g.name ? " for " + g.name : ""}? The link will stop working.`)) return;
    try {
      const r = await fetch(`/api/admin/guests/${g.id}`, { method: "DELETE", headers: authHeaders() });
      const d = await r.json().catch(() => ({}));
      if (d.error) setMsg(d.error); else { setMsg("Invitation deleted."); loadDetail(); }
    } catch {
      setMsg("Could not delete — check your connection and try again.");
    }
  }

  const dbWeddings = dedupeWeddings(weddings);
  const dbNames = new Set(dbWeddings.map(coupleKey));
  const permanentShown = PERMANENT.filter((x) => !dbNames.has(coupleKey(x)));
  const allCards = dedupeWeddings([...dbWeddings, ...permanentShown]);

  function openWedding(x: any) {
    setViewed(x);
    if (!x.permanent) { setSelected(x.id); setNewInvites([]); }
    setTimeout(() => document.getElementById("wedding-details")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }
  function prefillFrom(x: any) {
    setNewWedding({
      groom_name: x.groom_name, bride_name: x.bride_name,
      starts_at: String(x.starts_at).slice(0, 16),
      venue: x.venue || "", location_text: x.location_text || "",
      design_style: x.design_style || "", design_photo_url: x.design_photo_url || "",
      route_explanation: x.route_explanation || "",
      amount: String((x.amount_per_person_cents || 2000) / 100),
      people: String(x.number_of_people || 100),
      guest_limit: String(x.guest_limit || ""),
    });
    setFormOpen(true);
    setMsg(`Details for ${x.bride_name} & ${x.groom_name} filled in below — check them, then Create wedding to manage guests.`);
    setTimeout(() => document.getElementById("new-wedding-form")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }
  const viewedDetail = viewed?.permanent ? viewed : (w && viewed && w.id === viewed.id ? w : viewed);
  const vd = viewedDetail;
  const vdTotals = vd ? (() => { const sub = (vd.amount_per_person_cents || 0) * (vd.number_of_people || 0); return { sub, fee: Math.round(sub * 0.1), total: sub + Math.round(sub * 0.1) }; })() : null;

  return (
    <main className="wrap">
      <section className="page-head"><p className="eyebrow">Admin</p><h1>Your <em>weddings</em></h1>
      <p className="muted">{session.user?.email} · each wedding managed separately</p>
      <p>
        <a className="btn btn-ghost btn-small" href="/door">Door page</a>{" "}
        <a className="btn btn-ghost btn-small" href="/payments">Payments page — who is waiting</a>{" "}
        <button className="btn btn-ghost btn-small" onClick={signOut}>Sign out</button>
      </p></section>
      {msg && <p className="admin-msg" role="status">{msg}</p>}


      <section aria-label="All weddings">
        <h3 style={{textAlign:"center"}}>Weddings — tap one to see its details</h3>
        <div className="admin-wedding-grid">
          {allCards.map((x: any) => (
            <article key={x.id} className={`admin-wedding-card${viewed?.id === x.id ? " selected" : ""}`}
              onClick={() => openWedding(x)} role="button" tabIndex={0}
              aria-label={`See details for ${x.bride_name} and ${x.groom_name}`}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openWedding(x); } }}>
              {weddingPhoto(x)
                ? <img src={weddingPhoto(x) as string} alt={`${x.bride_name} and ${x.groom_name}`} />
                : <div className="awc-no-photo" aria-hidden="true">{String(x.bride_name || "?").charAt(0)} &amp; {String(x.groom_name || "?").charAt(0)}</div>}
              <div className="awc-body">
                <b>{x.bride_name} &amp; {x.groom_name}</b>
                <span className="muted">{fmtDT(x.starts_at)}</span>
                <span className="muted">{x.venue}</span>
                <span>{x.permanent ? "Tap to see details" : `${counts[x.id] ?? (selected === x.id ? allGuests.length : 0)} invitations`}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {vd && (
        <section className="card" id="wedding-details" aria-label="Wedding details">
          <h3>{vd.bride_name} &amp; {vd.groom_name} — wedding details</h3>
          {weddingPhoto(vd) && (
            <img className="details-photo" src={weddingPhoto(vd) as string} alt={`${vd.bride_name} and ${vd.groom_name}`} />
          )}
          <table><tbody>
            <tr><td>Couple</td><td>{vd.bride_name} &amp; {vd.groom_name}</td></tr>
            <tr><td>Date &amp; time</td><td>{fmtDT(vd.starts_at)}</td></tr>
            <tr><td>Venue</td><td>{vd.venue || "Not set"}</td></tr>
            <tr><td>Location</td><td>{vd.location_text || "Not set"}</td></tr>
            <tr><td>GPS</td><td>{vd.venue_lat != null && vd.venue_lng != null ? `${vd.venue_lat}, ${vd.venue_lng}` : "Not set"}</td></tr>
            <tr><td>Design</td><td>{vd.design_style || "Photo design"}</td></tr>
            <tr><td>Amount per person</td><td>{money(vd.amount_per_person_cents)}</td></tr>
            <tr><td>People</td><td>{vd.number_of_people ?? "Not set"}</td></tr>
            <tr><td>Subtotal</td><td>{vdTotals ? money(vdTotals.sub) : "—"}</td></tr>
            <tr><td>Service 10%</td><td>{vdTotals ? money(vdTotals.fee) : "—"}</td></tr>
            <tr><td><b>Exact total</b></td><td><b>{vdTotals ? money(vdTotals.total) : "—"}</b></td></tr>
            <tr><td>Guest limit</td><td>{vd.guest_limit ? vd.guest_limit : "No limit"}</td></tr>
            <tr><td>Edit-lock</td><td>{fmtDT(vd.edit_lock_at)}</td></tr>
            <tr><td>Get paid money</td><td>{vd.payment_open ? "Open" : "Secure / hidden until you unlock"}</td></tr>
            <tr><td>Invitations / claimed / checked in / paid</td>
              <td>{vd.permanent ? "Create this wedding below to start inviting guests" : `${stats.made} / ${stats.claimed} / ${stats.checkedIn} / ${stats.paid}`}</td></tr>
          </tbody></table>
          {vd.permanent ? (
            <p className="center"><button className="btn" onClick={() => prefillFrom(vd)}>Create this wedding to manage guests</button></p>
          ) : (
            <p className="muted center">Add invitations below — then every guest&apos;s link, photo and two private scans appear in <b>Invitations made</b>, ready for WhatsApp.</p>
          )}
        </section>
      )}

      {weddingsLoaded && weddings.length === 0 && (
        <section className="card center">
          <h3>No weddings yet — create your first wedding</h3>
          <p className="muted">
            The weddings on the homepage are our display designs, always there to show couples what their
            invitation can look like. Real guest management starts here: create a wedding below, then add
            invitations, see your guest list, and send each guest their photo invitation on WhatsApp.
          </p>
        </section>
      )}

      {weddings.length > 0 && (
        <>
          <label>Manage wedding</label>
          <select value={selected} onChange={(e) => { setSelected(e.target.value); setNewInvites([]); }}>
            {dbWeddings.map((x) => (
              <option key={x.id} value={x.id}>
                {x.groom_name} &amp; {x.bride_name} — {fmtDateSafe(x.starts_at, { day: "numeric", month: "long", year: "numeric" })}
              </option>
            ))}
          </select>
        </>
      )}

      <details className="card" id="new-wedding-form" open={formOpen || (weddingsLoaded && weddings.length === 0)} onToggle={(e:any)=>setFormOpen(e.currentTarget.open)}>
        <summary><b>+ New wedding</b></summary>
        <form onSubmit={createWedding}>
          <div className="grid2">
            <div><label>Groom</label><input required value={newWedding.groom_name || ""} onChange={(e) => setNewWedding({ ...newWedding, groom_name: e.target.value })} /></div>
            <div><label>Bride</label><input required value={newWedding.bride_name || ""} onChange={(e) => setNewWedding({ ...newWedding, bride_name: e.target.value })} /></div>
          </div>
          <label>Date &amp; time</label>
          <input type="datetime-local" required value={newWedding.starts_at || ""} onChange={(e) => setNewWedding({ ...newWedding, starts_at: e.target.value })} />
          <label>Venue</label><input value={newWedding.venue || ""} onChange={(e) => setNewWedding({ ...newWedding, venue: e.target.value })} />
          <label>Location text</label><input value={newWedding.location_text || ""} onChange={(e) => setNewWedding({ ...newWedding, location_text: e.target.value })} />
          <div className="grid2">
            <div><label>Amount per person ($)</label><input type="number" value={newWedding.amount} onChange={(e) => setNewWedding({ ...newWedding, amount: e.target.value })} /></div>
            <div><label>Number of people</label><input type="number" value={newWedding.people} onChange={(e) => setNewWedding({ ...newWedding, people: e.target.value })} /></div>
          </div>
          <label>Guest limit (max invitations, blank = no limit)</label>
          <input type="number" min="0" value={newWedding.guest_limit || ""} onChange={(e) => setNewWedding({ ...newWedding, guest_limit: e.target.value })} />
          <p className="center muted">
            Exact total: ${(((Number(newWedding.amount) || 0) * (Number(newWedding.people) || 0)) * 1.1).toLocaleString()} (incl. 10%)
          </p>
          <p className="center"><button className="btn">Create wedding</button></p>
        </form>
      </details>

      {w && (
        <>
          <section className="stats-row" aria-label="Wedding numbers">
            <div className="stat"><b>{stats.made}</b><span>Invitations made</span></div>
            <div className="stat"><b>{stats.claimed}</b><span>Filled details</span></div>
            <div className="stat"><b>{stats.notFilled}</b><span>Not filled yet</span></div>
            <div className="stat"><b>{stats.checkedIn}</b><span>Checked in</span></div>
            <div className="stat"><b>{stats.paid}</b><span>Paid</span></div>
            <div className="stat"><b>{stats.limit || "—"}</b><span>Guest limit</span></div>
            <div className="stat"><b>{stats.spotsLeft === null ? "Open" : stats.spotsLeft}</b><span>Spots left</span></div>
          </section>

          <section className="card" id="make-invitations">
            <h3>Add invitations</h3>
            <p className="muted">
              Make a personal invitation for a named guest, or blank invitations to send to anyone.
              Each one gets its own photo invitation and link, ready to send on WhatsApp.
            </p>
            <form onSubmit={makeGuests}>
              <div className="grid2">
                <div><label>Guest name (optional)</label>
                  <input placeholder="Leave blank for token-only invitations"
                    onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })} /></div>
                <div><label>Guest phone (optional, for WhatsApp)</label>
                  <input placeholder="+252 61 000 0000"
                    onChange={(e) => setGuestForm({ ...guestForm, phone: e.target.value })} /></div>
              </div>
              <label>How many blank invitations</label>
              <input type="number" min="1" max="200" value={guestForm.count}
                     onChange={(e) => setGuestForm({ ...guestForm, count: e.target.value })} />
              <p className="center"><button className="btn">Make invitations</button></p>
            </form>
            {newInvites.length > 0 && (
              <div>
                <h4>Just made — send them now</h4>
                {newInvites.map((g: any) => (
                  <div key={g.id} className="guest-row">
                    <div>
                      <b>{g.name || "Blank invitation"}</b> · code {g.code}<br />
                      <span className="muted break-link">{inviteLink(g)}</span>
                    </div>
                    <div className="guest-actions">
                      <button className="btn btn-small" onClick={() => shareGuestPhoto(g)} disabled={!!sharingId}>
                        {sharingId === g.id ? "Making photo…" : "WhatsApp photo + link"}
                      </button>
                      <button className="btn btn-ghost btn-small" onClick={() => copyLink(g)}>Copy link</button>
                      <a className="btn btn-ghost btn-small" href={whatsappLink(g)} target="_blank" rel="noreferrer">WhatsApp link only</a>
                      <a className="btn btn-ghost btn-small" href={inviteLink(g)} target="_blank" rel="noreferrer">Open photo</a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card" id="invitations-made">
            <h3>Invitations made ({allGuests.length}) — {stats.claimed} filled · {stats.notFilled} not filled yet</h3>
            <p className="muted">
              Every guest you gave a link to, for {w.bride_name} &amp; {w.groom_name}. Each invitation has its
              own private link, its own photo, and its own two private scans — 1 · Door and 2 · Get paid.
              Tap a scan to see it big. These links are private: only you see this list.
            </p>
            <p>
              <button className="btn btn-ghost btn-small" onClick={() => downloadCsv("guests")}>Guests CSV</button>{" "}
              <button className="btn btn-ghost btn-small" onClick={() => downloadCsv("payouts")}>Payments CSV</button>
            </p>
            <div className="grid2">
              <input placeholder="Search name, phone, code" value={search} onChange={(e) => setSearch(e.target.value)} />
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">All guests</option>
                <option value="filled">Filled details</option>
                <option value="notfilled">Not filled yet</option>
                <option value="checked">Checked in</option>
                <option value="notchecked">Not checked in</option>
                <option value="waiting">Waiting to be paid</option>
                <option value="paid">Paid</option>
              </select>
            </div>
            {allGuests.length > 0 && (
              <p>
                <button className="btn btn-ghost btn-small" onClick={() => bulkGuestAction("lock")}>Lock all details</button>{" "}
                <button className="btn btn-ghost btn-small" onClick={() => bulkGuestAction("unlock")}>Unlock all details</button>
              </p>
            )}
            {allGuests.length === 0 && (
              <p className="muted center">
                No invitations yet for this wedding. Add your first invitations above, then send each guest their link on WhatsApp.
              </p>
            )}
            {allGuests.length > 0 && guests.length === 0 && (
              <p className="muted center">
                No invitations match.{" "}
                <button className="btn btn-ghost btn-small" onClick={() => { setSearch(""); setFilter("all"); }}>Clear search</button>
              </p>
            )}
            {guests.map((g: any) => {
              const p = payoutByGuest[g.id];
              const filled = !!(g.claimed && (g.name || "").trim() && (g.phone || "").trim());
              const status = [
                filled ? "Filled details" : "Not filled yet",
                g.checked_in_at ? "Checked in" : "Not checked in",
                p ? (p.status === "paid" ? `Paid $${(p.amount_cents / 100).toLocaleString()}` : `Waiting $${(p.amount_cents / 100).toLocaleString()}`) : "No payment request",
              ].join(" · ");
              const scans = qrMap[g.token];
              const dearName = g.claimed && g.name ? `Dear ${g.name}` : "Dear your name, you're invited";
              return (
                <div key={g.id} className="guest-row invitation-row">
                  <div className="invite-thumb" aria-label={`Invitation photo for ${g.name || "blank invitation"}`}>
                    {weddingPhoto(w) ? (
                      <div className="invite-thumb-photo">
                        <img
                          className="invite-thumb-design"
                          src={weddingPhoto(w) as string}
                          alt={`${w.bride_name} and ${w.groom_name} invitation design`}
                        />
                        {couplePhoto(w) && (
                          <img
                            className="invite-thumb-inset"
                            src={couplePhoto(w) as string}
                            alt={`${w.bride_name} and ${w.groom_name}`}
                            onError={(e) => { e.currentTarget.style.display = "none"; }}
                          />
                        )}
                      </div>
                    ) : (
                      <div className="invite-thumb-design invite-thumb-no-photo" aria-hidden="true">
                        {w.bride_name} &amp; {w.groom_name}
                      </div>
                    )}
                    <div className="invite-thumb-strip">
                      <div className="invite-thumb-dear">{dearName}</div>
                      <div className="invite-thumb-scans">
                        <figure>
                          {scans?.door
                            ? <img src={scans.door} alt={`Door scan for ${g.name || "blank invitation"}`} onClick={() => setEnlargedQr({ src: scans.door, label: "1 · Door pass", name: g.name || "Blank invitation" })} />
                            : <span className="invite-thumb-scan-loading">…</span>}
                          <figcaption>1 · Door</figcaption>
                        </figure>
                        <figure>
                          {scans?.pay
                            ? <img src={scans.pay} alt={`Get paid scan for ${g.name || "blank invitation"}`} onClick={() => setEnlargedQr({ src: scans.pay, label: "2 · Get paid", name: g.name || "Blank invitation" })} />
                            : <span className="invite-thumb-scan-loading">…</span>}
                          <figcaption>2 · Get paid</figcaption>
                        </figure>
                      </div>
                    </div>
                  </div>
                  <div className="invitation-row-main">
                  <div>
                    {g.photo_url && <img className="thumb" src={g.photo_url} alt="" />}{" "}
                    <b>{g.name || "Blank invitation"}</b>{" "}
                    <span className={filled ? "badge badge-filled" : "badge badge-notfilled"}>{filled ? "Filled" : "Not filled"}</span>{" "}
                    <span className="badge">{g.checked_in_at ? "Checked in" : "Not checked in"}</span>{" "}
                    <span className="badge">{p ? (p.status === "paid" ? "Paid" : "Waiting to be paid") : "Not paid yet"}</span>
                    {g.phone ? <span className="muted"> · {g.phone}</span> : null}
                    <br /><span className="muted">Code {g.code} · {status}</span>
                    <br /><span className="muted">Their private link:</span>{" "}
                    <a className="break-link" href={inviteLink(g)} target="_blank" rel="noreferrer">{inviteLink(g)}</a>
                  </div>
                  <div className="guest-actions">
                    <button className="btn btn-small" onClick={() => shareGuestPhoto(g)} disabled={!!sharingId}>
                      {sharingId === g.id ? "Making photo…" : "WhatsApp photo + link"}
                    </button>
                    <a className="btn btn-ghost btn-small" href={whatsappLink(g)} target="_blank" rel="noreferrer">WhatsApp link only</a>
                    <button className="btn btn-ghost btn-small" onClick={() => copyLink(g)}>Copy link</button>
                    <button className="btn btn-ghost btn-small" onClick={() => downloadGuestPhoto(g)}>Download photo</button>
                    <a className="btn btn-ghost btn-small" href={inviteLink(g)} target="_blank" rel="noreferrer">Open</a>
                    {!g.checked_in_at && g.claimed && (
                      <button className="btn btn-ghost btn-small" onClick={() => guestAction(g, "checkin")}>Check in</button>
                    )}
                    {p && p.status !== "paid" && (
                      <button className="btn btn-small"
                        onClick={async () => { const d = await api(`/api/admin/payouts/${p.id}`, "POST", { paid: true }); if (!d.error) setMsg(`Marked Paid${g.name ? " for " + g.name : ""}.`); loadDetail(); }}>Mark Paid</button>
                    )}
                    {p && p.status === "paid" && (
                      <button className="btn btn-ghost btn-small"
                        onClick={async () => { const d = await api(`/api/admin/payouts/${p.id}`, "POST", { paid: false }); if (!d.error) setMsg("Moved back to waiting."); loadDetail(); }}>Undo Paid</button>
                    )}
                    {p && (
                      <button className="btn btn-ghost btn-small"
                        onClick={async () => {
                          if (!window.confirm("Reset this payment request? The guest can submit again.")) return;
                          try {
                            const r = await fetch(`/api/admin/payouts/${p.id}`, { method: "DELETE", headers: authHeaders() });
                            const d = await r.json().catch(() => ({}));
                            if (d.error) setMsg(d.error); else { setMsg("Payment request reset — guest can submit again."); loadDetail(); }
                          } catch { setMsg("Could not reset — check your connection and try again."); }
                        }}>Reset payment</button>
                    )}
                    {g.details_locked ? (
                      <button className="btn btn-ghost btn-small" onClick={() => guestAction(g, "unlock")}>Unlock</button>
                    ) : (
                      <button className="btn btn-ghost btn-small" onClick={() => guestAction(g, "lock")}>Lock</button>
                    )}
                    <button className="btn btn-ghost btn-small"
                      onClick={async () => { if (window.confirm("Regenerate this invitation? The old link and code will stop working.")) { await guestAction(g, "regenerate"); setMsg("New link and code made — send the guest the new link."); } }}>Regenerate</button>
                    <button className="btn btn-ghost btn-small" onClick={() => deleteGuest(g)}>Delete</button>
                  </div>
                  <p className="muted" style={{ fontSize: "0.85rem", margin: "6px 0 0" }}>
                    One tap makes this guest&apos;s photo and opens WhatsApp — no choosing from your gallery.
                  </p>
                  </div>
                </div>
              );
            })}
          </section>


          <section className="card">
            <h3>{w.groom_name} &amp; {w.bride_name}</h3>
            <p className="muted">{fmtDT(w.starts_at)} · {w.venue}</p>
            <div className="pay-control" aria-label="Get paid control">
              <h4>Get paid page — {w.payment_open ? "OPEN" : "CLOSED"}</h4>
              <p className="muted">
                {w.payment_open
                  ? "Guests can open Get paid now and submit their phone, holder name and wallet."
                  : w.payment_unlock_at
                    ? `Closed now. It opens by itself on ${fmtDT(w.payment_unlock_at)}. Guests see payment secure until then.`
                    : "Closed. Guests see payment secure and cannot submit until you open it."}
              </p>
              <p>
                {w.payment_open ? (
                  <button className="btn" onClick={() => setMoney({ hide_now: true }, "Get paid page is now CLOSED for this wedding.")}>Close Get paid now</button>
                ) : (
                  <button className="btn" onClick={() => setMoney({ unlock_now: true }, "Get paid page is now OPEN for this wedding.")}>Open Get paid now</button>
                )}
              </p>
              <div className="grid2">
                <div><label>Or schedule opening</label>
                  <input type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} /></div>
                <div style={{alignSelf:"end"}}>
                  <button className="btn btn-ghost btn-small" disabled={!scheduleAt}
                    onClick={() => { const iso = isoOrNull(scheduleAt); if (iso) setMoney({ schedule_unlock_at: iso }, `Get paid will open by itself on ${fmtDT(iso)}.`); }}>
                    Schedule opening</button>{" "}
                  {w.payment_unlock_at && !w.payment_open && (
                    <button className="btn btn-ghost btn-small"
                      onClick={() => setMoney({ cancel_schedule: true }, "Scheduled opening cancelled. Get paid stays closed.")}>
                      Cancel schedule</button>
                  )}
                </div>
              </div>
              {payMsg && <p className="admin-msg" role="status">{payMsg}</p>}
            </div>
            <div className="grid2">
              <div><label>Design photo (you bring it)</label>
                <input type="file" accept="image/jpeg,image/png,image/webp"
                       onChange={(e) => e.target.files?.[0] && upload("design-photos", e.target.files[0], "design_photo_url")} /></div>
              <div><label>Couple photo</label>
                <input type="file" accept="image/jpeg,image/png,image/webp"
                       onChange={(e) => e.target.files?.[0] && upload("couple-photos", e.target.files[0], "couple_photo_url")} />
                <p className="muted" style={{ fontSize: "0.85rem", margin: "6px 0 0" }}>
                  Add the couple&apos;s photo and it will appear inside every invitation photo for this wedding.
                </p></div>
            </div>
            {detail.dashboard && (
              <table><tbody>
                <tr><td>Expected (guests)</td><td>${(detail.dashboard.subtotalCents / 100).toLocaleString()}</td></tr>
                <tr><td>Service 10%</td><td>${(detail.dashboard.serviceFeeCents / 100).toLocaleString()}</td></tr>
                <tr><td><b>Exact total</b></td><td><b>${(detail.dashboard.totalCents / 100).toLocaleString()}</b></td></tr>
                <tr><td>Requested</td><td>${(detail.dashboard.requestedCents / 100).toLocaleString()}</td></tr>
                <tr><td>Paid</td><td>${(detail.dashboard.paidCents / 100).toLocaleString()}</td></tr>
                <tr><td>Remaining</td><td>${(detail.dashboard.remainingCents / 100).toLocaleString()}</td></tr>
                <tr><td>Invited / claimed / checked in</td>
                    <td>{detail.dashboard.invited} / {detail.dashboard.claimed} / {detail.dashboard.checkedIn}</td></tr>
              </tbody></table>
            )}
            <p>
              <button className="btn btn-ghost btn-small" onClick={() => downloadCsv("guests")}>Guests CSV</button>{" "}
              <button className="btn btn-ghost btn-small" onClick={() => downloadCsv("payouts")}>Payments CSV</button>
            </p>
            <details>
              <summary><b>Edit wedding details</b></summary>
              {(() => { const f = editForm || {
                groom_name: w.groom_name, bride_name: w.bride_name,
                starts_at: String(w.starts_at).slice(0, 16), venue: w.venue || "",
                location_text: w.location_text || "", route_explanation: w.route_explanation || "",
                message: w.message || "", amount: String((w.amount_per_person_cents || 0) / 100),
                people: String(w.number_of_people || 0), guest_limit: String(w.guest_limit || ""),
                edit_lock_at: w.edit_lock_at ? String(w.edit_lock_at).slice(0, 16) : "",
              }; const setF = (k: string) => (e: any) => setEditForm({ ...f, [k]: e.target.value });
              return (
              <form onSubmit={async (e) => { e.preventDefault();
                const d = await api(`/api/weddings/${selected}`, "PATCH", {
                  groom_name: f.groom_name, bride_name: f.bride_name,
                  starts_at: isoOrNull(f.starts_at) || w.starts_at,
                  venue: f.venue, location_text: f.location_text,
                  route_explanation: f.route_explanation, message: f.message,
                  amount_per_person_cents: Math.round((Number(f.amount) || 0) * 100),
                  number_of_people: Number(f.people) || 0,
                  guest_limit: Number(f.guest_limit) || 0,
                  edit_lock_at: isoOrNull(f.edit_lock_at),
                });
                if (!d.error) { setMsg("Wedding details saved."); loadDetail(); loadWeddings(); } }}>
                <div className="grid2">
                  <div><label>Groom</label><input value={f.groom_name} onChange={setF("groom_name")} /></div>
                  <div><label>Bride</label><input value={f.bride_name} onChange={setF("bride_name")} /></div>
                </div>
                <label>Date &amp; time</label><input type="datetime-local" value={f.starts_at} onChange={setF("starts_at")} />
                <label>Venue</label><input value={f.venue} onChange={setF("venue")} />
                <label>Location text</label><input value={f.location_text} onChange={setF("location_text")} />
                <label>Route explanation (what guests read)</label>
                <input value={f.route_explanation} onChange={setF("route_explanation")} />
                <label>Message</label><input value={f.message} onChange={setF("message")} />
                <div className="grid2">
                  <div><label>Amount per person ($)</label><input type="number" step="0.01" value={f.amount} onChange={setF("amount")} /></div>
                  <div><label>Number of people</label><input type="number" value={f.people} onChange={setF("people")} /></div>
                </div>
                <div className="grid2">
                  <div><label>Guest limit (0 = no limit)</label><input type="number" value={f.guest_limit} onChange={setF("guest_limit")} /></div>
                  <div><label>Edit-lock time (guests cannot change after)</label>
                    <input type="datetime-local" value={f.edit_lock_at} onChange={setF("edit_lock_at")} /></div>
                </div>
                <p className="center"><button className="btn btn-small">Save wedding details</button></p>
              </form> ); })()}
            </details>
            <p><button className="btn btn-ghost btn-small" onClick={async () => {
              if (!window.confirm(`Delete the wedding ${w.bride_name} & ${w.groom_name} and all its guests? This cannot be undone.`)) return;
              try {
                const r = await fetch(`/api/weddings/${selected}`, { method: "DELETE", headers: authHeaders() });
                const d = await r.json().catch(() => ({}));
                if (d.error) setMsg(d.error);
                else { setMsg("Wedding deleted."); setDetail(null); setSelected(""); setViewed(null); loadWeddings(); }
              } catch { setMsg("Could not delete — check your connection and try again."); }
            }}>Delete this wedding</button></p>
          </section>

          <section className="card" id="door">
            <h3>Door check-in</h3>
            <p className="muted">
              Door now has its own page: <a href="/door"><b>Open the Door page</b></a> — welcome every
              guest by name there. You can also check a code here. Wrong wedding = rejected.
            </p>
            <input value={doorCode} onChange={(e) => setDoorCode(e.target.value)} placeholder="Guest code" />
            <p>
              <button className="btn btn-ghost btn-small" onClick={() => door(false)}>Check</button>{" "}
              <button className="btn btn-small" onClick={() => door(true)}>Check in</button>
            </p>
            {doorResult && <p>{doorResult}</p>}
          </section>

          <section className="card">
            <h3>Activity</h3>
            {(detail.audit || []).slice(0, 30).map((a: any) => (
              <p key={a.id} className="muted">
                {fmtDateSafe(a.created_at, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {a.action} · {a.detail} · {a.actor}
              </p>
            ))}
          </section>
        </>
      )}

      <section className="card">
        <h3>Meher orders</h3>
        {orders.length === 0 && <p className="muted">No orders yet.</p>}
        {orders.map((o: any) => (
          <div key={o.id} style={{ borderBottom: "1px solid var(--border)", padding: "10px 0" }}>
            <b>{o.groom_name} &amp; {o.bride_name}</b> · {o.hotel} · {o.status}<br />
            <span className="muted">
              ${((Number(o.amount_per_person_cents) || 0) / 100).toLocaleString()} × {o.number_of_people} people ·
              exact total ${((o.totals?.totalCents ?? 0) / 100).toLocaleString()} · {o.contact_name} {o.contact_phone}
            </span><br />
            <button className="btn btn-ghost btn-small" onClick={async () => {
              await api(`/api/admin/orders/${o.id}/apply`, "PATCH", { status: "contacted" }); loadOrders();
            }}>Mark contacted</button>{" "}
            <button className="btn btn-ghost btn-small" onClick={async () => {
              if (!window.confirm("Delete this order?")) return;
              try {
                const r = await fetch(`/api/admin/orders/${o.id}/apply`, { method: "DELETE", headers: authHeaders() });
                const d = await r.json().catch(() => ({}));
                if (d.error) setMsg(d.error); else { setMsg("Order deleted."); loadOrders(); }
              } catch { setMsg("Could not delete — check your connection and try again."); }
            }}>Delete order</button>{" "}
            {!o.applied_wedding_id && (
              <button className="btn btn-small" onClick={async () => {
                const d = await api(`/api/admin/orders/${o.id}/apply`, "POST", {});
                if (d.wedding) { setMsg("New wedding created from order."); loadOrders(); loadWeddings(); setSelected(d.wedding.id); }
              }}>Apply — create wedding</button>
            )}
          </div>
        ))}
      </section>

      {enlargedQr && (
        <div className="modal-overlay" onClick={() => setEnlargedQr(null)} role="dialog" aria-modal="true" aria-label={`${enlargedQr.label} scan for ${enlargedQr.name}`}>
          <div className="modal-card center" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <button className="modal-close" onClick={() => setEnlargedQr(null)} aria-label="Close scan">×</button>
            <div className="modal-body">
              <p className="eyebrow">Private scan</p>
              <h3>{enlargedQr.label}</h3>
              <p className="muted">{enlargedQr.name} — this scan belongs to this guest alone.</p>
              <img src={enlargedQr.src} alt={`${enlargedQr.label} scan for ${enlargedQr.name}`} style={{ width: "min(300px, 80vw)", height: "auto" }} />
              <p><button className="btn btn-ghost btn-small" onClick={() => setEnlargedQr(null)}>Back to invitations</button></p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
