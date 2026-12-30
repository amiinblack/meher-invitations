"use client";
import { useCallback, useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase";


const PERMANENT: any[] = [
  { id: "perm-nafisa-sultan", permanent: true, groom_name: "Sultan", bride_name: "Nafisa", starts_at: "2026-08-14T16:00:00", venue: "Safaari Grand Wedding Hall", location_text: "Maka Al-Mukarama Road, Mogadishu", design_photo_url: "/designs/design-1-nafisa-sultan.webp", design_style: "Maroon", amount_per_person_cents: 2000, number_of_people: 100, guest_limit: 100, edit_lock_at: "2026-08-13T16:00:00", money_hidden: true, payment_open: false, route_explanation: "Safaari Grand Wedding Hall is on Maka Al-Mukarama Road in central Mogadishu." },
  { id: "perm-hodan-ahmed", permanent: true, groom_name: "Ahmed", bride_name: "Hodan", starts_at: "2026-08-22T16:00:00", venue: "Jazeera Palace Hotel", location_text: "Airport Road, Mogadishu", design_photo_url: "/designs/design-2-hodan-ahmed.webp", design_style: "Ivory Gold", amount_per_person_cents: 2000, number_of_people: 100, guest_limit: 100, edit_lock_at: "2026-08-21T16:00:00", money_hidden: true, payment_open: false, route_explanation: "Jazeera Palace Hotel is on Airport Road, Mogadishu, near Aden Adde International Airport." },
  { id: "perm-fadumo-yusuf", permanent: true, groom_name: "Yusuf", bride_name: "Fadumo", starts_at: "2026-09-04T16:00:00", venue: "Decale Hotel", location_text: "Airport Road, Mogadishu", design_photo_url: "/designs/design-3-fadumo-yusuf.webp", design_style: "Blush Rose", amount_per_person_cents: 2000, number_of_people: 100, guest_limit: 100, edit_lock_at: "2026-09-03T16:00:00", money_hidden: true, payment_open: false, route_explanation: "Decale Hotel is on Airport Road in Mogadishu." },
  { id: "perm-amina-khalid", permanent: true, groom_name: "Khalid", bride_name: "Amina", starts_at: "2026-09-12T16:00:00", venue: "SYL Hotel", location_text: "Airport Road, Mogadishu", design_photo_url: "/designs/design-4-amina-khalid.webp", design_style: "Midnight", amount_per_person_cents: 2000, number_of_people: 100, guest_limit: 100, edit_lock_at: "2026-09-11T16:00:00", money_hidden: true, payment_open: false, route_explanation: "SYL Hotel is on Airport Road in Mogadishu." },
];

function fmtDT(iso: any) {
  if (!iso) return "Not set";
  return new Date(iso).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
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

  const authHeaders = useCallback(() => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${session?.access_token || ""}`,
  }), [session]);

  useEffect(() => {
    const supabase = browserClient();
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadWeddings = useCallback(async () => {
    const r = await fetch("/api/weddings");
    const d = await r.json();
    setWeddings(d.weddings || []);
    setWeddingsLoaded(true);
    if (session) {
      const entries = await Promise.all((d.weddings || []).map(async (x: any) => {
        try {
          const rr = await fetch(`/api/admin/weddings/${x.id}`, { headers: { Authorization: `Bearer ${session.access_token}` } });
          const dd = await rr.json();
          return [x.id, (dd.guests || []).length] as const;
        } catch { return [x.id, 0] as const; }
      }));
      setCounts(Object.fromEntries(entries));
    }
    if (!selected && d.weddings?.[0]) setSelected(d.weddings[0].id);
  }, [selected, session]);

  const loadDetail = useCallback(async () => {
    if (!selected || !session) return;
    const r = await fetch(`/api/admin/weddings/${selected}`, { headers: authHeaders() });
    const d = await r.json().catch(() => ({}));
    if (d.error) { setMsg(`Could not load this wedding: ${d.error}`); setDetail(null); }
    else { setDetail(d); setEditForm(null); }
  }, [selected, session, authHeaders]);

  const loadOrders = useCallback(async () => {
    if (!session) return;
    const r = await fetch("/api/orders", { headers: authHeaders() });
    const d = await r.json();
    setOrders(d.orders || []);
  }, [session, authHeaders]);

  useEffect(() => { if (session) { loadWeddings(); loadOrders(); } }, [session]); // eslint-disable-line
  useEffect(() => { loadDetail(); }, [loadDetail]);
  useEffect(() => {
    if (detail && window.location.hash) {
      document.querySelector(window.location.hash)?.scrollIntoView({ behavior: "smooth" });
    }
  }, [detail?.wedding?.id]); // eslint-disable-line

  async function signIn() {
    const supabase = browserClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/admin` },
    });
  }

  async function signOut() {
    const supabase = browserClient();
    await supabase.auth.signOut();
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
      starts_at: newWedding.starts_at ? new Date(newWedding.starts_at).toISOString() : null,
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
    const fd = new FormData();
    fd.append("file", file); fd.append("bucket", bucket);
    const r = await fetch("/api/upload", {
      method: "POST",
      headers: { Authorization: `Bearer ${session?.access_token || ""}` },
      body: fd,
    });
    const d = await r.json();
    if (d.url) {
      await api(`/api/weddings/${selected}`, "PATCH", { [field]: d.url });
      setMsg("Photo saved."); loadDetail(); loadWeddings();
    } else setMsg(d.error || "Upload failed");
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
    setDoorResult(d.error || `${d.guest.name} — party of ${d.guest.party_size}${d.guest.checked_in_at ? " · checked in" : ""}`);
    if (!d.error) loadDetail();
  }

  async function downloadCsv(type: string) {
    const r = await fetch(`/api/admin/weddings/${selected}/export?type=${type}`, { headers: authHeaders() });
    if (!r.ok) { const d = await r.json().catch(() => ({})); setMsg(d.error || "CSV download failed"); return; }
    const blob = await r.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `${type}.csv`; a.click();
  }

  if (!session) {
    return (
      <main className="wrap center">
        <section className="page-head"><p className="eyebrow">Admin</p><h1>Admin <em>sign in</em></h1>
        <p className="muted">Sign in with Google. Only approved admin emails can manage weddings.</p>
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
  function whatsappLink(g: any) {
    const date = w ? new Date(w.starts_at).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";
    const text =
      `Assalamu alaikum${g.name ? " " + g.name : ""}! You are invited to the meher of ${w?.groom_name} & ${w?.bride_name} on ${date} at ${w?.venue || w?.location_text || ""}. ` +
      `Your personal invitation is here: ${inviteLink(g)} — open it to see your invitation photo, fill in your details, and keep your door pass safe. We look forward to welcoming you.`;
    const digits = (g.phone || "").replace(/\D/g, "");
    return digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
  }
  function copyLink(g: any) {
    navigator.clipboard?.writeText(inviteLink(g));
    setMsg(`Invitation link copied${g.name ? " for " + g.name : ""}.`);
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
    const r = await fetch(`/api/admin/guests/${g.id}`, { method: "DELETE", headers: authHeaders() });
    const d = await r.json().catch(() => ({}));
    if (d.error) setMsg(d.error); else { setMsg("Invitation deleted."); loadDetail(); }
  }

  const wkey = (x: any) => `${String(x.groom_name).trim().toLowerCase()}&${String(x.bride_name).trim().toLowerCase()}`;
  const seenCards = new Set<string>();
  const dbWeddings = weddings.filter((x) => { const k = `${wkey(x)}|${new Date(x.starts_at).getTime()}`; if (seenCards.has(k)) return false; seenCards.add(k); return true; });
  const dbNames = new Set(dbWeddings.map(wkey));
  const permanentShown = PERMANENT.filter((x) => !dbNames.has(wkey(x)));
  const allCards = [...dbWeddings, ...permanentShown].sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());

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
      <p><button className="btn secondary" onClick={signOut}>Sign out</button></p></section>
      {msg && <p className="admin-msg" role="status">{msg}</p>}


      <section aria-label="All weddings">
        <h3 style={{textAlign:"center"}}>Weddings — tap one to see its details</h3>
        <div className="admin-wedding-grid">
          {allCards.map((x: any) => (
            <article key={x.id} className={`admin-wedding-card${viewed?.id === x.id ? " selected" : ""}`}
              onClick={() => openWedding(x)} role="button" tabIndex={0}
              aria-label={`See details for ${x.bride_name} and ${x.groom_name}`}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openWedding(x); } }}>
              {(x.design_photo_url || x.couple_photo_url)
                ? <img src={x.design_photo_url || x.couple_photo_url} alt={`${x.bride_name} and ${x.groom_name}`} />
                : <img src="/designs/design-1-nafisa-sultan.webp" alt={`${x.bride_name} and ${x.groom_name}`} />}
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
          {(vd.design_photo_url || vd.couple_photo_url) && (
            <img className="details-photo" src={vd.design_photo_url || vd.couple_photo_url} alt={`${vd.bride_name} and ${vd.groom_name}`} />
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
            <p className="muted center">Guest list, Add invitations and WhatsApp sending for this wedding are below.</p>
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
                {x.groom_name} &amp; {x.bride_name} — {new Date(x.starts_at).toLocaleDateString("en-GB")}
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
                      <button className="btn btn-ghost btn-small" onClick={() => copyLink(g)}>Copy link</button>
                      <a className="btn btn-small" href={whatsappLink(g)} target="_blank" rel="noreferrer">WhatsApp</a>
                      <a className="btn btn-ghost btn-small" href={inviteLink(g)} target="_blank" rel="noreferrer">Open photo</a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <h3>{w.groom_name} &amp; {w.bride_name}</h3>
            <p className="muted">{new Date(w.starts_at).toLocaleString("en-GB")} · {w.venue}</p>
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
                    onClick={() => setMoney({ schedule_unlock_at: new Date(scheduleAt).toISOString() }, `Get paid will open by itself on ${fmtDT(new Date(scheduleAt).toISOString())}.`)}>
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
                       onChange={(e) => e.target.files?.[0] && upload("couple-photos", e.target.files[0], "couple_photo_url")} /></div>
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
                  starts_at: f.starts_at ? new Date(f.starts_at).toISOString() : w.starts_at,
                  venue: f.venue, location_text: f.location_text,
                  route_explanation: f.route_explanation, message: f.message,
                  amount_per_person_cents: Math.round((Number(f.amount) || 0) * 100),
                  number_of_people: Number(f.people) || 0,
                  guest_limit: Number(f.guest_limit) || 0,
                  edit_lock_at: f.edit_lock_at ? new Date(f.edit_lock_at).toISOString() : null,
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
              const r = await fetch(`/api/weddings/${selected}`, { method: "DELETE", headers: authHeaders() });
              const d = await r.json().catch(() => ({}));
              if (d.error) setMsg(d.error);
              else { setMsg("Wedding deleted."); setDetail(null); setSelected(""); setViewed(null); loadWeddings(); }
            }}>Delete this wedding</button></p>
          </section>

          <section className="card" id="door">
            <h3>Door check-in</h3>
            <p className="muted">Scan or type the guest code. Wrong wedding = rejected.</p>
            <input value={doorCode} onChange={(e) => setDoorCode(e.target.value)} placeholder="Guest code" />
            <p>
              <button className="btn btn-ghost btn-small" onClick={() => door(false)}>Check</button>{" "}
              <button className="btn btn-small" onClick={() => door(true)}>Check in</button>
            </p>
            {doorResult && <p>{doorResult}</p>}
          </section>

          <section className="card">
            <h3>Guest list ({allGuests.length}) — {stats.claimed} filled · {stats.notFilled} not filled yet</h3>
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
              <p className="muted center">No invitations yet for this wedding. Add your first invitations above, then send each guest their link on WhatsApp.</p>
            )}
            {guests.map((g: any) => {
              const p = payoutByGuest[g.id];
              const filled = !!(g.claimed && (g.name || "").trim() && (g.phone || "").trim());
              const status = [
                filled ? "Filled details" : "Not filled yet",
                g.checked_in_at ? "Checked in" : "Not checked in",
                p ? (p.status === "paid" ? `Paid $${(p.amount_cents / 100).toLocaleString()}` : `Waiting $${(p.amount_cents / 100).toLocaleString()}`) : "No payment request",
              ].join(" · ");
              return (
                <div key={g.id} className="guest-row">
                  <div>
                    {g.photo_url && <img className="thumb" src={g.photo_url} alt="" />}{" "}
                    <b>{g.name || "No name yet"}</b>{" "}
                    <span className={filled ? "badge badge-filled" : "badge badge-notfilled"}>{filled ? "Filled" : "Not filled"}</span>
                    {g.phone ? <span className="muted"> · {g.phone}</span> : null}
                    <br /><span className="muted">Code {g.code} · {status}</span>
                    <br /><span className="muted break-link">{inviteLink(g)}</span>
                  </div>
                  <div className="guest-actions">
                    <button className="btn btn-ghost btn-small" onClick={() => copyLink(g)}>Copy link</button>
                    <a className="btn btn-small" href={whatsappLink(g)} target="_blank" rel="noreferrer">WhatsApp</a>
                    <a className="btn btn-ghost btn-small" href={inviteLink(g)} target="_blank" rel="noreferrer">Download photo</a>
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
                          const r = await fetch(`/api/admin/payouts/${p.id}`, { method: "DELETE", headers: authHeaders() });
                          const d = await r.json().catch(() => ({}));
                          if (d.error) setMsg(d.error); else { setMsg("Payment request reset — guest can submit again."); loadDetail(); }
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
                </div>
              );
            })}
          </section>

          <section className="card">
            <h3>Activity</h3>
            {(detail.audit || []).slice(0, 30).map((a: any) => (
              <p key={a.id} className="muted">
                {new Date(a.created_at).toLocaleString("en-GB")} · {a.action} · {a.detail} · {a.actor}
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
              ${(o.amount_per_person_cents / 100).toLocaleString()} × {o.number_of_people} people ·
              exact total ${(o.totals.totalCents / 100).toLocaleString()} · {o.contact_name} {o.contact_phone}
            </span><br />
            <button className="btn btn-ghost btn-small" onClick={async () => {
              await api(`/api/admin/orders/${o.id}/apply`, "PATCH", { status: "contacted" }); loadOrders();
            }}>Mark contacted</button>{" "}
            <button className="btn btn-ghost btn-small" onClick={async () => {
              if (!window.confirm("Delete this order?")) return;
              const r = await fetch(`/api/admin/orders/${o.id}/apply`, { method: "DELETE", headers: authHeaders() });
              const d = await r.json().catch(() => ({}));
              if (d.error) setMsg(d.error); else { setMsg("Order deleted."); loadOrders(); }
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
    </main>
  );
}
