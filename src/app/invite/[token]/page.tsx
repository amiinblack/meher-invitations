"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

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
  const [now, setNow] = useState(Date.now());
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/invite/${token}`);
    const d = await r.json().catch(() => ({}));
    if (d.error) setError(d.error);
    else {
      setData(d);
      // Prefill what Admin already wrote, so the guest only confirms.
      setName((prev) => prev || d.guest?.name || "");
      setPhone((prev) => prev || d.guest?.phone || "");
      setPay((prev: any) => ({ ...prev, phone: prev.phone || d.guest?.phone || "" }));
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
  const diff = Math.max(0, new Date(wedding.starts_at).getTime() - now);
  const days = Math.floor(diff / 864e5), hours = Math.floor(diff / 36e5) % 24,
        mins = Math.floor(diff / 6e4) % 60, secs = Math.floor(diff / 1e3) % 60;

  async function uploadGuestPhoto(file: File) {
    const fd = new FormData();
    fd.append("file", file); fd.append("bucket", "guest-photos"); fd.append("token", token);
    const r = await fetch("/api/upload", { method: "POST", body: fd });
    const d = await r.json();
    if (d.url) { setPhotoUrl(d.url); setMsg("Your photo added. It will not be on the invitation photo."); }
    else setMsg(d.error || "Upload failed");
  }

  async function claim(e: any) {
    e.preventDefault();
    const r = await fetch(`/api/invite/${token}/claim`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, photo_url: photoUrl || null }),
    });
    const d = await r.json();
    setMsg(d.error || "Saved. Your name is now on your invitation photo.");
    if (!d.error) load();
  }

  async function submitPayout(e: any) {
    e.preventDefault();
    const r = await fetch(`/api/invite/${token}/payout`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pay),
    });
    const d = await r.json();
    setMsg(d.error || d.message);
    if (!d.error) load();
  }

  /** Composite invitation photo: design photo + bottom strip with name + both QRs.
      Guest photo/phone are NEVER drawn into it — name only. */
  async function downloadPhoto() {
    const canvas = canvasRef.current!;
    const W = 900, designH = 1100, stripH = 430;
    canvas.width = W; canvas.height = designH + stripH;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, canvas.height);

    const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
      const img = new Image(); img.crossOrigin = "anonymous";
      img.onload = () => res(img); img.onerror = rej; img.src = src;
    });

    if (wedding.design_photo_url) {
      try {
        const img = await loadImg(wedding.design_photo_url);
        const scale = Math.max(W / img.width, designH / img.height);
        const w = img.width * scale, h = img.height * scale;
        ctx.drawImage(img, (W - w) / 2, (designH - h) / 2, w, h);
      } catch { /* fall through to card */ }
    } else {
      ctx.fillStyle = "#0b6b3a"; ctx.font = "bold 54px Georgia"; ctx.textAlign = "center";
      ctx.fillText(`${wedding.groom_name}`, W / 2, 420);
      ctx.fillText("&", W / 2, 500);
      ctx.fillText(`${wedding.bride_name}`, W / 2, 580);
      ctx.font = "30px Georgia"; ctx.fillStyle = "#5f7268";
      ctx.fillText(new Date(wedding.starts_at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }), W / 2, 660);
      ctx.fillText(wedding.venue, W / 2, 710);
    }

    // Bottom strip
    ctx.fillStyle = "#07331d"; ctx.fillRect(0, designH, W, stripH);
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    ctx.font = "bold 40px Georgia";
    ctx.fillText(dearName, W / 2, designH + 64);
    ctx.font = "26px Georgia";
    ctx.fillText(`${new Date(wedding.starts_at).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" })} · ${wedding.venue}`, W / 2, designH + 108);

    const qrSize = 220, y = designH + 140;
    if (doorQr) ctx.drawImage(await loadImg(doorQr), W / 2 - qrSize - 40, y, qrSize, qrSize);
    if (payQr) ctx.drawImage(await loadImg(payQr), W / 2 + 40, y, qrSize, qrSize);
    ctx.font = "bold 26px Georgia";
    ctx.fillText("1 · Door pass", W / 2 - qrSize / 2 - 40, y + qrSize + 40);
    ctx.fillText(wedding.payment_open ? "2 · Get paid" : "2 · Get paid · Secure", W / 2 + qrSize / 2 + 40, y + qrSize + 40);

    const a = document.createElement("a");
    a.download = "meher-invitation.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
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
        {wedding.design_photo_url ? (
          <img className="design-photo" src={wedding.design_photo_url} alt="Invitation design" />
        ) : wedding.couple_photo_url ? (
          <div className="arch"><img src={wedding.couple_photo_url} alt="Couple" /></div>
        ) : (
          <div className="invite-fallback">
            <h2>{wedding.groom_name} &amp; {wedding.bride_name}</h2>
            <p className="muted">{new Date(wedding.starts_at).toLocaleString("en-GB")}<br />{wedding.venue}</p>
          </div>
        )}
        <div className="strip">
          <div className="dear">{dearName}</div>
          <div>{new Date(wedding.starts_at).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" })} · {wedding.venue}</div>
          <div className="qr-row">
            <figure>{doorQr && <img className="qr" src={doorQr} alt="Door pass scan" />}<figcaption>1 · Door pass</figcaption></figure>
            <figure>{payQr && <img className="qr" src={payQr} alt="Get paid scan" />}
              <figcaption>2 · Get paid{wedding.payment_open ? "" : " · Secure"}</figcaption></figure>
          </div>
          <p style={{ marginBottom: 0 }}>Code: {guest.code}</p>
        </div>
      </div>

      <p className="center">
        <button className="btn" onClick={downloadPhoto}>Download invitation photo</button>{" "}
        <button className="btn btn-ghost" onClick={() => setShowRoute(!showRoute)}>How to get there</button>
      </p>
      <canvas ref={canvasRef} style={{ display: "none" }} />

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
