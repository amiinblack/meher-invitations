"use client";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { downloadInvitationPhoto, shareInvitationPhoto, INSET_ERROR_LINE } from "@/lib/invitation-photo";
import { weddingPhoto, couplePhoto, fmtDateSafe, safeTime } from "@/lib/wedding-shared";

export default function InvitePage({ params }: { params: { token: string } }) {
  const token = params.token;
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [doorQr, setDoorQr] = useState("");
  const [payQr, setPayQr] = useState("");
  const [showRoute, setShowRoute] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [pay, setPay] = useState<any>({ payment_type: "EVC Plus" });
  const [msg, setMsg] = useState("");
  const [sharing, setSharing] = useState(false);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/invite/${token}`);
      const d = await r.json().catch(() => ({}));
      if (d.error) setError(d.error);
      else if (!d.guest || !d.wedding) setError("Invitation not found");
      else {
        setError("");
        setData(d);
        // Prefill what Admin already wrote, so the guest only confirms.
        setName((prev) => prev || d.guest?.name || "");
        setPhone((prev) => prev || d.guest?.phone || "");
        setPay((prev: any) => ({ ...prev, phone: prev.phone || d.guest?.phone || "" }));
      }
    } catch {
      // Keep any already-loaded invitation on screen; only a first load
      // with nothing to show becomes a calm error.
      setData((prev: any) => {
        if (!prev) setError("Could not load your invitation. Please check your connection and refresh.");
        return prev;
      });
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);
  // Keep Get paid open/closed + Paid status fresh without manual refresh.
  useEffect(() => {
    const t = setInterval(load, 20000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(t); window.removeEventListener("focus", onFocus); };
  }, [load]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const url = `${window.location.origin}/invite/${token}`;
    QRCode.toDataURL(url, { width: 320, margin: 1 }).then(setDoorQr).catch(() => {});
    QRCode.toDataURL(`${url}#get-paid`, { width: 320, margin: 1 }).then(setPayQr).catch(() => {});
  }, [token]);

  if (error) return <main className="wrap center"><h1>Invitation</h1><p className="error">{error}</p></main>;
  if (!data) return <main className="wrap center"><p>Loading…</p></main>;

  const { guest, wedding, payout } = data;
  const dearName = guest.claimed && guest.name ? `Dear ${guest.name}` : "Dear your name, you're invited";
  const diff = Math.max(0, (safeTime(wedding.starts_at) ?? now) - now);
  const days = Math.floor(diff / 864e5), hours = Math.floor(diff / 36e5) % 24,
        mins = Math.floor(diff / 6e4) % 60, secs = Math.floor(diff / 1e3) % 60;

  async function uploadGuestPhoto(file: File) {
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("bucket", "guest-photos"); fd.append("token", token);
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      const d = await r.json().catch(() => ({}));
      if (d.url) { setPhotoUrl(d.url); setMsg("Your photo added. It will not be on the invitation photo."); }
      else setMsg(d.error || "Upload failed — please try again.");
    } catch {
      setMsg("Upload failed — check your connection and try again.");
    }
  }

  async function claim(e: any) {
    e.preventDefault();
    try {
      const r = await fetch(`/api/invite/${token}/claim`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, photo_url: photoUrl || null }),
      });
      const d = await r.json().catch(() => ({}));
      setMsg(d.error || "Saved. Your name is now on your invitation photo.");
      if (!d.error) load();
    } catch {
      setMsg("Could not save — check your connection and try again.");
    }
  }

  async function submitPayout(e: any) {
    e.preventDefault();
    try {
      const r = await fetch(`/api/invite/${token}/payout`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pay),
      });
      const d = await r.json().catch(() => ({}));
      setMsg(d.error || d.message || "Request success — wait 5 minutes to get paid");
      if (!d.error) load();
    } catch {
      setMsg("Could not send your request — check your connection and try again.");
    }
  }

  /** Composite invitation photo: design photo + bottom strip with name + both
      private scans. Guest photo/phone are NEVER drawn into it — name only. */
  function photoOpts(onInsetError?: () => void) {
    return {
      onInsetError,
      designPhotoUrl: weddingPhoto(wedding),
      couplePhotoUrl: couplePhoto(wedding),
      groomName: wedding.groom_name,
      brideName: wedding.bride_name,
      startsAt: wedding.starts_at,
      venue: wedding.venue,
      dearName,
      doorQr,
      payQr,
      paymentOpen: wedding.payment_open,
      filename: `invitation-${(guest.name || "blank").trim().replace(/\s+/g, "-")}-${wedding.groom_name}-${wedding.bride_name}.png`,
    };
  }

  async function downloadPhoto() {
    try {
      let insetFailed = false;
      await downloadInvitationPhoto(photoOpts(() => { insetFailed = true; }));
      if (insetFailed) setMsg(INSET_ERROR_LINE);
    } catch (e: any) {
      setMsg(e?.message || "Could not download your invitation photo. Please try again.");
    }
  }

  /** Photo + link together in one share — no selecting a photo from the phone. */
  async function sharePhoto() {
    if (sharing) return;
    setSharing(true);
    try {
      const link = `${window.location.origin}/invite/${token}`;
      const text =
        `My invitation to the meher of ${wedding.groom_name} & ${wedding.bride_name} ` +
        `on ${fmtDateSafe(wedding.starts_at)} at ${wedding.venue || ""}. My invitation link: ${link}`;
      let insetFailed = false;
      const result = await shareInvitationPhoto({
        ...photoOpts(() => { insetFailed = true; }),
        text,
        title: `${wedding.groom_name} & ${wedding.bride_name} — Meher Invitation`,
        whatsappUrl: `https://wa.me/?text=${encodeURIComponent(text)}`,
      });
      if (insetFailed) setMsg(INSET_ERROR_LINE);
      else if (result === "fallback") {
        setMsg("Photo downloaded. In WhatsApp, attach the photo you just downloaded — the message and link are already written.");
      }
    } catch (e: any) {
      setMsg(e?.message || "Could not share your invitation photo. Please try Download instead.");
    } finally {
      setSharing(false);
    }
  }

  return (
    <main className="wrap">
      <section className="page-head">
        <p className="eyebrow">Meher &amp; Wedding Invitation</p>
        <h1>{wedding.groom_name} <em>&amp;</em> {wedding.bride_name}</h1>
        <p className="muted">{wedding.message}</p>
        {msg && <p className="admin-msg" role="status">{msg}</p>}
      </section>

      {/* Design photo + bottom strip */}
      <div className="card invite-card">
        {weddingPhoto(wedding) ? (
          <div className="invite-photo-wrap">
            <img className="design-photo" src={weddingPhoto(wedding) as string} alt="Invitation design" />
            {couplePhoto(wedding) && (
              <img
                className="couple-inset"
                src={couplePhoto(wedding) as string}
                alt={`${wedding.bride_name} and ${wedding.groom_name}`}
                onError={(e) => { e.currentTarget.style.display = "none"; }}
              />
            )}
          </div>
        ) : (
          <div className="invite-fallback">
            <h2>{wedding.groom_name} &amp; {wedding.bride_name}</h2>
            <p className="muted">{fmtDateSafe(wedding.starts_at)}<br />{wedding.venue}</p>
          </div>
        )}
        <div className="strip">
          <div className="dear">{dearName}</div>
          <div>{fmtDateSafe(wedding.starts_at, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" })} · {wedding.venue}</div>
          <div className="qr-row">
            <figure>{doorQr && <img className="qr" src={doorQr} alt="Door pass scan" />}<figcaption>1 · Door pass</figcaption></figure>
            <figure>{payQr && <img className="qr" src={payQr} alt="Get paid scan" />}
              <figcaption>2 · Get paid{wedding.payment_open ? "" : " · Secure"}</figcaption></figure>
          </div>
          <p style={{ marginBottom: 0 }}>Code: {guest.code}</p>
        </div>
      </div>

      <p className="center">
        <button className="btn" onClick={sharePhoto} disabled={sharing}>
          {sharing ? "Making your photo…" : "Share my invitation"}
        </button>{" "}
        <button className="btn btn-ghost" onClick={downloadPhoto}>Download invitation photo</button>{" "}
        <button className="btn btn-ghost" onClick={() => setShowRoute(!showRoute)}>How to get there</button>
      </p>

      {showRoute && (
        <section className="card">
          <h3>Route explanation</h3>
          <p>{wedding.route_explanation || `Head to ${wedding.venue}${wedding.location_text ? `, ${wedding.location_text}` : ""}. Show your Door pass scan at the entrance.`}</p>
          <p><a className="btn btn-small" href={wedding.maps_url} target="_blank" rel="noreferrer">Open in Google Maps</a></p>
        </section>
      )}

      <section className="center">
        <div className="countdown">
          <div><b>{days}</b>days</div><div><b>{hours}</b>hours</div>
          <div><b>{mins}</b>mins</div><div><b>{secs}</b>secs</div>
        </div>
        {guest.checked_in_at && <p className="success">Checked in. Welcome!</p>}
      </section>

      {guest.claimed && (
        <section className="card center">
          <h3>Your details are saved</h3>
          <p className="success">{guest.name} · {guest.phone}</p>
          <p className="muted">Your name is on your invitation photo. Show scan 1 at the door.</p>
        </section>
      )}
      {!guest.claimed && (
        <form className="card" onSubmit={claim}>
          <h3>Your details</h3>
          <p className="muted">Enter once. Your name goes on your invitation photo. Your photo and number stay private — never on the photo.</p>
          <label>Your name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Dear your name" />
          <label>Your phone</label>
          <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+252 61 000 0000" />
          <label>Your photo (optional)</label>
          <input type="file" accept="image/jpeg,image/png,image/webp"
                 onChange={(e) => e.target.files?.[0] && uploadGuestPhoto(e.target.files[0])} />
          <p className="center"><button className="btn">Save</button></p>
        </form>
      )}

      <section className="card" id="get-paid">
        <h3>Get paid</h3>
        <p>Payment secure. No one leaves until paid. No one leaves with 2 people&apos;s money.</p>
        <p className="muted">The family holds the money. We pay the guests.</p>
        {payout ? (
          payout.status === "paid" ? (
            <p className="success">Paid. Thank you for coming.</p>
          ) : (
            <p className="success">Request success — wait 5 minutes to get paid</p>
          )
        ) : wedding.payment_open ? (
          <form onSubmit={submitPayout}>
            {wedding.amount_cents != null && <p>Amount: <b>${(wedding.amount_cents / 100).toLocaleString()}</b></p>}
            <label>Phone number</label>
            <input required value={pay.phone || ""} onChange={(e) => setPay({ ...pay, phone: e.target.value })} placeholder="+252 61 000 0000" />
            <label>Phone holder name</label>
            <input required value={pay.holder_name || ""} onChange={(e) => setPay({ ...pay, holder_name: e.target.value })} />
            <label>Payment type</label>
            <select value={pay.payment_type} onChange={(e) => setPay({ ...pay, payment_type: e.target.value })}>
              <option>EVC Plus</option><option>eDahab</option><option>Jeeb</option>
            </select>
            <p className="center"><button className="btn">Request payment</button></p>
          </form>
        ) : (
          <p className="muted">We will open it at the wedding. Keep your invitation safe.</p>
        )}
      </section>

      </main>
  );
}
