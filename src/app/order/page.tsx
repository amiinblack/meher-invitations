"use client";
import { useMemo, useState } from "react";
import BottomNav from "@/components/BottomNav";

const DESIGNS = ["emerald-arch", "ivory-gold", "midnight-gold", "blush-rose", "coastal"];

export default function OrderPage() {
  const [form, setForm] = useState<any>({ design_style: "emerald-arch", amount: "20", people: "100" });
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [designUrl, setDesignUrl] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const totals = useMemo(() => {
    const subtotal = (Number(form.amount) || 0) * (Number(form.people) || 0);
    const fee = Math.round(subtotal * 0.1 * 100) / 100;
    return { subtotal, fee, total: subtotal + fee };
  }, [form.amount, form.people]);

  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  function fetchGps() {
    if (!navigator.geolocation) return setMsg("GPS not available — type the location instead.");
    navigator.geolocation.getCurrentPosition(
      (p) => { setGps({ lat: p.coords.latitude, lng: p.coords.longitude }); setMsg("Hotel location saved from GPS."); },
      () => setMsg("Could not fetch location — type it as text instead.")
    );
  }

  async function uploadDesign(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "design-photos");
    const r = await fetch("/api/upload", { method: "POST", body: fd });
    const d = await r.json();
    if (d.url) { setDesignUrl(d.url); setMsg("Design photo added."); }
    else setMsg(d.error || "Upload failed");
  }

  async function submit(e: any) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const r = await fetch("/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        groom_name: form.groom_name, bride_name: form.bride_name,
        starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
        hotel: form.hotel, location_text: form.location_text,
        venue_lat: gps?.lat ?? null, venue_lng: gps?.lng ?? null,
        design_style: form.design_style, design_photo_url: designUrl || null,
        message: form.message,
        amount_per_person_cents: Math.round((Number(form.amount) || 0) * 100),
        number_of_people: Number(form.people) || 0,
        contact_name: form.contact_name, contact_phone: form.contact_phone,
      }),
    });
    const d = await r.json();
    setBusy(false);
    setMsg(d.error || "Order received. We will contact you. Payment secure — the family holds the money, we pay the guests.");
  }

  return (
    <main className="wrap">
      <section className="hero">
        <p className="eyebrow">Order</p>
        <h1>Order for your meher</h1>
        <p className="muted">Your design. Your names. Your hall.<br />Guests scan in, and get paid secure.</p>
      </section>
      <form className="card" onSubmit={submit}>
        <div className="grid2">
          <div><label>Groom name</label><input required value={form.groom_name || ""} onChange={set("groom_name")} /></div>
          <div><label>Bride name</label><input required value={form.bride_name || ""} onChange={set("bride_name")} /></div>
        </div>
        <label>Date &amp; time</label>
        <input type="datetime-local" value={form.starts_at || ""} onChange={set("starts_at")} />
        <label>Design</label>
        <select value={form.design_style} onChange={set("design_style")}>
          {DESIGNS.map((d) => <option key={d} value={d}>{d.replace(/-/g, " ")}</option>)}
        </select>
        <label>Or bring your own design photo</label>
        <input type="file" accept="image/jpeg,image/png,image/webp"
               onChange={(e) => e.target.files?.[0] && uploadDesign(e.target.files[0])} />
        {designUrl && <img className="design-photo" src={designUrl} alt="Your design" />}
        <label>Hotel / hall</label>
        <input value={form.hotel || ""} onChange={set("hotel")} />
        <label>Location (type it)</label>
        <input value={form.location_text || ""} onChange={set("location_text")} placeholder="Road, area, city" />
        <p><button type="button" className="btn btn-ghost btn-small" onClick={fetchGps}>Use my current location</button>
        {gps && <span className="muted"> GPS saved</span>}</p>
        <div className="grid2">
          <div><label>Amount per person ($)</label><input type="number" min="0" step="0.01" value={form.amount} onChange={set("amount")} /></div>
          <div><label>Number of people</label><input type="number" min="0" value={form.people} onChange={set("people")} /></div>
        </div>
        <p className="center">
          ${totals.subtotal.toLocaleString()} + 10% (${totals.fee.toLocaleString()})<br />
          <b>Exact total you pay: ${totals.total.toLocaleString()}</b>
        </p>
        <div className="grid2">
          <div><label>Your name</label><input value={form.contact_name || ""} onChange={set("contact_name")} /></div>
          <div><label>Your phone</label><input value={form.contact_phone || ""} onChange={set("contact_phone")} placeholder="+252 61 000 0000" /></div>
        </div>
        <label>Message (short)</label>
        <input value={form.message || ""} onChange={set("message")} />
        <p className="center"><button className="btn" disabled={busy}>{busy ? "Sending…" : "Send order"}</button></p>
        {msg && <p className="center">{msg}</p>}
      </form>
      <BottomNav />
    </main>
  );
}
