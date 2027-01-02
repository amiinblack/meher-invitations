"use client";
import { useEffect, useMemo, useState } from "react";
import { fetchJson } from "@/lib/http";
import { mogadishuInputToIso } from "@/lib/wedding-shared";
import Link from "next/link";
import { ContactBand } from "@/components/PublicPage";
import { PRICE_STATEMENT } from "@/lib/public-content";

const DESIGNS = [
  { value: "maroon", label: "Maroon" },
  { value: "ivory-gold", label: "Ivory Gold" },
  { value: "blush-rose", label: "Blush Rose" },
  { value: "midnight", label: "Midnight" },
  { value: "emerald-arch", label: "Emerald Arch" },
];

export default function OrderPage() {
  const [form, setForm] = useState<any>({ design_style: "maroon", amount: "20", people: "100" });
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [designUrl, setDesignUrl] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const totals = useMemo(() => {
    const subtotal = (Number(form.amount) || 0) * (Number(form.people) || 0);
    const fee = Math.round(subtotal * 0.1 * 100) / 100;
    return { subtotal, fee, total: subtotal + fee };
  }, [form.amount, form.people]);

  useEffect(() => {
    const d = new URLSearchParams(window.location.search).get("design");
    if (d && DESIGNS.some((x) => x.value === d)) setForm((f: any) => ({ ...f, design_style: d }));
  }, []);

  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  function fetchGps() {
    if (gpsBusy) return;
    if (!navigator.geolocation) return setMsg("GPS not available — type the location instead.");
    setGpsBusy(true); setMsg("Getting your location…");
    navigator.geolocation.getCurrentPosition(
      (p) => { setGps({ lat: p.coords.latitude, lng: p.coords.longitude }); setMsg("Hotel location saved from GPS."); setGpsBusy(false); },
      () => { setMsg("Could not fetch location — type it as text instead."); setGpsBusy(false); },
      { timeout: 15000 }
    );
  }

  async function uploadDesign(file: File) {
    if (uploading) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "design-photos");
      const res = await fetchJson("/api/upload", { method: "POST", body: fd }, "Upload failed — please try again.");
      if (res.ok && res.data.url) { setDesignUrl(res.data.url); setMsg("Design photo added."); }
      else setMsg(res.error || "Upload failed — please try again.");
    } catch {
      setMsg("Upload failed — check your connection and try again.");
    } finally { setUploading(false); }
  }

  async function submit(e: any) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setMsg("");
    try {
      const res = await fetchJson("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groom_name: form.groom_name, bride_name: form.bride_name,
          starts_at: mogadishuInputToIso(form.starts_at),
          hotel: form.hotel, location_text: form.location_text,
          venue_lat: gps?.lat ?? null, venue_lng: gps?.lng ?? null,
          design_style: form.design_style, design_photo_url: designUrl || null,
          message: form.message,
          amount_per_person_cents: Math.round((Number(form.amount) || 0) * 100),
          number_of_people: Number(form.people) || 0,
          contact_name: form.contact_name, contact_phone: form.contact_phone,
        }),
      });
      if (!res.ok || !res.data.order?.id) {
        // Never claim the order arrived when the server did not save it.
        setMsg(res.error || "Order was NOT received — please tap Send order again.");
        return;
      }
      setMsg("Order received. We will contact you. Payment secure — the family holds the money, we pay the guests.");
    } catch {
      setMsg("Could not send your order — check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wrap">
      <section className="page-head">
        <p className="eyebrow">Order</p>
        <h1>Order for <em>your meher</em></h1>
        <p className="muted">Your design. Your names. Your hall.<br />Guests are welcomed by name, and get paid secure.</p>
      </section>
      <p className="center order-more">
        <Link href="/somali-meher-invitations">How Casuumad meher invitations work</Link>
      </p>
      <form className="card" onSubmit={submit}>
        <div className="grid2">
          <div><label htmlFor="order-groom">Groom name</label><input id="order-groom" autoComplete="name" required value={form.groom_name || ""} onChange={set("groom_name")} /></div>
          <div><label htmlFor="order-bride">Bride name</label><input id="order-bride" autoComplete="name" required value={form.bride_name || ""} onChange={set("bride_name")} /></div>
        </div>
        <label htmlFor="order-date">Date &amp; time</label>
        <input id="order-date" type="datetime-local" value={form.starts_at || ""} onChange={set("starts_at")} />
        <label htmlFor="order-design">Design</label>
        <select id="order-design" value={form.design_style} onChange={set("design_style")}>
          {DESIGNS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
        <label htmlFor="order-design-photo">Or bring your own design photo</label>
        <input id="order-design-photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading}
               onChange={(e) => e.target.files?.[0] && uploadDesign(e.target.files[0])} />
        {uploading && <p className="muted" role="status">Uploading design photo…</p>}
        {designUrl && <img loading="lazy" decoding="async" className="design-photo order-design-preview" src={designUrl} alt="Your design" />}
        <label htmlFor="order-hotel">Hotel / hall</label>
        <input id="order-hotel" autoComplete="organization" value={form.hotel || ""} onChange={set("hotel")} />
        <label htmlFor="order-location">Location (type it)</label>
        <input id="order-location" autoComplete="street-address" value={form.location_text || ""} onChange={set("location_text")} placeholder="Road, area, city" />
        <p><button type="button" className="btn btn-ghost btn-small" onClick={fetchGps} disabled={gpsBusy}>{gpsBusy ? "Getting location…" : "Use my current location"}</button>
        {gps && <span className="muted"> GPS saved</span>}</p>
        <div className="grid2">
          <div><label htmlFor="order-amount">Amount per person ($)</label><input id="order-amount" inputMode="decimal" type="number" min="0" step="0.01" value={form.amount} onChange={set("amount")} /></div>
          <div><label htmlFor="order-people">Number of people</label><input id="order-people" inputMode="numeric" type="number" min="0" value={form.people} onChange={set("people")} /></div>
        </div>
        <div className="total-box">
          ${totals.subtotal.toLocaleString()} + 10% (${totals.fee.toLocaleString()})<br />
          Exact total you pay<br /><b>${totals.total.toLocaleString()}</b>
          <p className="muted">{PRICE_STATEMENT}</p>
        </div>
        <div className="grid2">
          <div><label htmlFor="order-contact-name">Your name</label><input id="order-contact-name" autoComplete="name" value={form.contact_name || ""} onChange={set("contact_name")} /></div>
          <div><label htmlFor="order-contact-phone">Your phone</label><input id="order-contact-phone" autoComplete="tel" inputMode="tel" value={form.contact_phone || ""} onChange={set("contact_phone")} placeholder="Your phone number" /></div>
        </div>
        <label htmlFor="order-message">Message (short)</label>
        <input id="order-message" value={form.message || ""} onChange={set("message")} />
        <p className="center"><button className={`btn${busy ? " btn-spinner" : ""}`} disabled={busy || uploading}>{busy ? "Sending order…" : "Send order"}</button></p>
        {msg && <p className="center">{msg}</p>}
      </form>
      <ContactBand />
    </main>
  );
}
