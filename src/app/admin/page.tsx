"use client";
import { useCallback, useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase";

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
    if (!selected && d.weddings?.[0]) setSelected(d.weddings[0].id);
  }, [selected]);

  const loadDetail = useCallback(async () => {
    if (!selected || !session) return;
    const r = await fetch(`/api/admin/weddings/${selected}`, { headers: authHeaders() });
    const d = await r.json();
    if (d.error) setMsg(d.error); else setDetail(d);
  }, [selected, session, authHeaders]);

  const loadOrders = useCallback(async () => {
    if (!session) return;
    const r = await fetch("/api/orders", { headers: authHeaders() });
    const d = await r.json();
    setOrders(d.orders || []);
  }, [session, authHeaders]);

  useEffect(() => { if (session) { loadWeddings(); loadOrders(); } }, [session]); // eslint-disable-line
  useEffect(() => { loadDetail(); }, [loadDetail]);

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
    const r = await fetch(url, { method, headers: authHeaders(), body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (d.error) setMsg(d.error);
    return d;
  }

  async function createWedding(e: any) {
    e.preventDefault();
    const d = await api("/api/weddings", "POST", {
      ...newWedding,
      starts_at: newWedding.starts_at ? new Date(newWedding.starts_at).toISOString() : null,
      amount_per_person_cents: Math.round((Number(newWedding.amount) || 0) * 100),
      number_of_people: Number(newWedding.people) || 0,
      guest_limit: Number(newWedding.guest_limit) || 0,
    });
    if (d.wedding) { setMsg("Wedding created."); setSelected(d.wedding.id); loadWeddings(); }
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
    if (d.guests) { setMsg(`${d.guests.length} invitation(s) made.`); loadDetail(); }
  }

  async function door(checkin: boolean) {
    const d = await api("/api/door", "POST", { wedding_id: selected, code: doorCode.trim(), checkin });
    setDoorResult(d.error || `${d.guest.name} — party of ${d.guest.party_size}${d.guest.checked_in_at ? " · checked in" : ""}`);
    if (!d.error) loadDetail();
  }

  async function downloadCsv(type: string) {
    const r = await fetch(`/api/admin/weddings/${selected}/export?type=${type}`, { headers: authHeaders() });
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
  const guests = (detail?.guests || []).filter((g: any) => {
    const q = search.toLowerCase();
    const match = !q || g.name.toLowerCase().includes(q) || g.phone.includes(q) || g.code.toLowerCase().includes(q);
    const status =
      filter === "all" ? true :
      filter === "claimed" ? g.claimed :
      filter === "unclaimed" ? !g.claimed :
      filter === "checked" ? !!g.checked_in_at : true;
    return match && status;
  });
  const payoutByGuest: Record<string, any> = {};
  (detail?.payouts || []).forEach((p: any) => { payoutByGuest[p.guest_id] = p; });

  return (
    <main className="wrap">
      <section className="page-head"><p className="eyebrow">Admin</p><h1>Your <em>weddings</em></h1>
      <p className="muted">{session.user?.email} · each wedding managed separately</p>
      <p><button className="btn secondary" onClick={signOut}>Sign out</button></p></section>
      {msg && <p className="center">{msg}</p>}

      <label>Manage wedding</label>
      <select value={selected} onChange={(e) => setSelected(e.target.value)}>
        {weddings.map((x) => (
          <option key={x.id} value={x.id}>
            {x.groom_name} &amp; {x.bride_name} — {new Date(x.starts_at).toLocaleDateString("en-GB")}
          </option>
        ))}
      </select>

      <details className="card">
        <summary><b>+ New wedding</b></summary>
        <form onSubmit={createWedding}>
          <div className="grid2">
            <div><label>Groom</label><input required onChange={(e) => setNewWedding({ ...newWedding, groom_name: e.target.value })} /></div>
            <div><label>Bride</label><input required onChange={(e) => setNewWedding({ ...newWedding, bride_name: e.target.value })} /></div>
          </div>
          <label>Date &amp; time</label>
          <input type="datetime-local" required onChange={(e) => setNewWedding({ ...newWedding, starts_at: e.target.value })} />
          <label>Venue</label><input onChange={(e) => setNewWedding({ ...newWedding, venue: e.target.value })} />
          <label>Location text</label><input onChange={(e) => setNewWedding({ ...newWedding, location_text: e.target.value })} />
          <div className="grid2">
            <div><label>Amount per person ($)</label><input type="number" value={newWedding.amount} onChange={(e) => setNewWedding({ ...newWedding, amount: e.target.value })} /></div>
            <div><label>Number of people</label><input type="number" value={newWedding.people} onChange={(e) => setNewWedding({ ...newWedding, people: e.target.value })} /></div>
          </div>
          <p className="center muted">
            Exact total: ${(((Number(newWedding.amount) || 0) * (Number(newWedding.people) || 0)) * 1.1).toLocaleString()} (incl. 10%)
          </p>
          <p className="center"><button className="btn">Create wedding</button></p>
        </form>
      </details>

      {w && (
        <>
          <section className="card">
            <h3>{w.groom_name} &amp; {w.bride_name}</h3>
            <p className="muted">{new Date(w.starts_at).toLocaleString("en-GB")} · {w.venue}</p>
            <p>
              Money: <b>{w.payment_open ? "OPEN" : "Secure / hidden"}</b>{" "}
              {w.payment_open ? (
                <button className="btn btn-ghost btn-small" onClick={async () => { await api(`/api/weddings/${selected}`, "PATCH", { hide_now: true }); loadDetail(); }}>Hide now</button>
              ) : (
                <button className="btn btn-small" onClick={async () => { await api(`/api/weddings/${selected}`, "PATCH", { unlock_now: true }); loadDetail(); }}>Unlock Get paid</button>
              )}
            </p>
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

          <section className="card" id="make-invitations">
            <h3>Make invitations</h3>
            <form onSubmit={makeGuests}>
              <div className="grid2">
                <div><label>Guest name (blank = token only)</label>
                  <input onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })} /></div>
                <div><label>How many</label>
                  <input type="number" min="1" max="200" value={guestForm.count}
                         onChange={(e) => setGuestForm({ ...guestForm, count: e.target.value })} /></div>
              </div>
              <p className="center"><button className="btn">Make invitation(s)</button></p>
            </form>
          </section>

          <section className="card">
            <h3>Guest list</h3>
            <div className="grid2">
              <input placeholder="Search name, phone, code" value={search} onChange={(e) => setSearch(e.target.value)} />
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">All</option><option value="claimed">Claimed</option>
                <option value="unclaimed">Blank</option><option value="checked">Checked in</option>
              </select>
            </div>
            <table><thead><tr><th>Guest</th><th>Code</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {guests.map((g: any) => {
                const p = payoutByGuest[g.id];
                const link = `${window.location.origin}/invite/${g.token}`;
                return (
                  <tr key={g.id}>
                    <td>{g.photo_url && <img className="thumb" src={g.photo_url} alt="" />}{" "}
                        {g.name || <span className="muted">Blank</span>}<br />
                        <span className="muted">{g.phone}</span></td>
                    <td>{g.code}</td>
                    <td>{g.checked_in_at ? "Checked in" : g.claimed ? "Claimed" : "Blank"}
                        {p ? <><br />{p.status === "paid" ? "Paid" : "Waiting"} ${(p.amount_cents / 100).toLocaleString()}</> : null}</td>
                    <td>
                      <button className="btn btn-ghost btn-small"
                        onClick={() => { navigator.clipboard?.writeText(link); setMsg("Guest link copied."); }}>Share link</button>{" "}
                      {!g.checked_in_at && g.claimed && (
                        <button className="btn btn-ghost btn-small"
                          onClick={async () => { await api(`/api/admin/guests/${g.id}`, "POST", { action: "checkin" }); loadDetail(); }}>Check in</button>
                      )}{" "}
                      {p && p.status !== "paid" && (
                        <button className="btn btn-small"
                          onClick={async () => { await api(`/api/admin/payouts/${p.id}`, "POST", { paid: true }); loadDetail(); }}>Tick Paid</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody></table>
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
