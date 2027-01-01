"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { downloadInvitationPhoto, shareInvitationPhoto, INSET_ERROR_LINE } from "@/lib/invitation-photo";
import { weddingPhoto, couplePhoto, fmtDateSafe, safeTime } from "@/lib/wedding-shared";
import { fetchJson } from "@/lib/http";
import { SITE_NAME } from "@/lib/brand";

/**
 * Keyed by token: opening a different invitation link remounts the
 * whole page, so guest A's name/phone/photo/scans can never be shown
 * or submitted under guest B's token.
 */
export default function InvitePage({ params }: { params: { token: string } }) {
  return <InvitePageInner key={params.token} token={params.token} />;
}

function InvitePageInner({ token }: { token: string }) {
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
  const [formMsg, setFormMsg] = useState("");
  const [sharing, setSharing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadSeq = useRef(0);
  const load = useCallback(async (): Promise<any> => {
    const seq = ++loadSeq.current;
    try {
      const res = await fetchJson(`/api/invite/${encodeURIComponent(token)}`, { cache: "no-store" }, "Could not load your invitation. Please refresh.");
      const d = res.data;
      if (seq !== loadSeq.current) return null; // a newer load (e.g. after Save) wins
      if (!res.ok || !d.guest || !d.wedding) {
        // Keep an already-loaded invitation on screen through a
        // transient failure; only a first load shows the error page.
        setData((prev: any) => {
          if (!prev) {
            setError(res.status === 404
              ? "Invitation not found. Please open the personal link we sent you, or check the code and try again."
              : res.error || "Could not load your invitation. Please refresh.");
          }
          return prev;
        });
        return null;
      }
      setError("");
      setData(d);
      // Prefill what Admin already wrote, so the guest only confirms.
      // A claimed guest's inputs always mirror the database row.
      if (d.guest.claimed) { setName(d.guest.name || ""); setPhone(d.guest.phone || ""); }
      else {
        setName((prev) => prev || d.guest?.name || "");
        setPhone((prev) => prev || d.guest?.phone || "");
      }
      setPay((prev: any) => ({ ...prev, phone: prev.phone || d.guest?.phone || "", holder_name: prev.holder_name || d.guest?.name || "" }));
      return d;
    } catch {
      // Keep any already-loaded invitation on screen; only a first load
      // with nothing to show becomes a calm error.
      setData((prev: any) => {
        if (!prev) setError("Could not load your invitation. Please check your connection and refresh.");
        return prev;
      });
      return null;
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
    let cancelled = false;
    const url = `${window.location.origin}/invite/${token}`;
    QRCode.toDataURL(url, { width: 320, margin: 1 })
      .then((v) => { if (!cancelled) setDoorQr(v); }).catch(() => {});
    QRCode.toDataURL(`${url}#get-paid`, { width: 320, margin: 1 })
      .then((v) => { if (!cancelled) setPayQr(v); }).catch(() => {});
    return () => { cancelled = true; };
  }, [token]);

  if (error) return <main className="wrap center"><section className="page-head"><h1>Invitation</h1><p className="muted" role="alert">{error}</p></section></main>;
  if (!data) return (
    <main className="wrap" aria-label="Loading your invitation" aria-busy="true">
      <section className="page-head">
        <h1 className="visually-hidden">Your invitation</h1>
        <div className="skeleton skeleton-line" style={{ width: "55%", margin: "0 auto 14px" }} />
        <div className="skeleton skeleton-line" style={{ width: "75%", height: 34, margin: "0 auto" }} />
      </section>
      <div className="card invite-card" aria-hidden="true">
        <div className="skeleton invite-photo-skeleton" />
        <div className="strip">
          <div className="skeleton skeleton-line" style={{ width: "50%", margin: "0 auto 16px" }} />
          <div className="qr-row">
            <span className="qr-placeholder skeleton" /><span className="qr-placeholder skeleton" />
          </div>
        </div>
      </div>
      <p className="center muted">Loading your invitation…</p>
    </main>
  );

  const { guest, wedding, payout } = data;
  // Live preview: as the guest types, their name appears on the strip.
  // After Save, the saved name shows everywhere. Placeholder only when
  // there is truly no name yet. Phone never goes on the photo.
  // Saved + locked: the database name, exactly as refresh will read it.
  // Not yet saved (or Admin-unlocked for correction): live typed preview.
  const displayName = (guest.claimed && guest.edit_locked
    ? (guest.name || "")
    : (name.trim() || guest.name || "")).trim();
  const dearName = displayName ? `Dear ${displayName}` : "Dear your name, you're invited";

  async function uploadGuestPhoto(file: File) {
    if (uploading) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("bucket", "guest-photos"); fd.append("token", token);
      const res = await fetchJson("/api/upload", { method: "POST", body: fd }, "Upload failed — please try again.");
      if (res.ok && res.data.url) { setPhotoUrl(res.data.url); setMsg("Your photo added. It will not be on the invitation photo."); }
      else setMsg(res.error || "Upload failed — please try again.");
    } catch {
      setMsg("Upload failed — check your connection and try again.");
    } finally { setUploading(false); }
  }

  async function claim(e: any) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormMsg("");
    try {
      const res = await fetchJson(`/api/invite/${encodeURIComponent(token)}/claim`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, photo_url: photoUrl || null }),
      }, "Not saved — please tap Save again.");
      const d = res.data;
      if (!res.ok || d.error || !d.saved || !d.guest?.name) {
        // Honest failure INSIDE the form, where the guest is looking.
        // The typed name on the strip is only a preview until Save
        // succeeds — say so, keep the form and typed values for retry.
        const line = res.error || d.error || "Not saved — please tap Save again.";
        setFormMsg(`${line} Your name on the invitation above is only a preview until it saves.`);
        setMsg(line);
        return;
      }
      // Proof path: success only after a FRESH GET returns the saved
      // name from the database — never from the typed preview. The strip
      // then shows exactly what refresh/Admin/door will read.
      loadSeq.current++; // any older in-flight load must not overwrite this
      const fresh = await load();
      const storedName = String(fresh?.guest?.name || "").trim();
      if (!fresh || !fresh.guest?.claimed || storedName !== String(d.guest.name).trim()) {
        const line = "Not saved yet — we could not confirm your name in the database. Please tap Save again.";
        setFormMsg(line); setMsg(line);
        return;
      }
      setName(storedName); setPhone(fresh.guest.phone || "");
      setPay((prev: any) => ({ ...prev, phone: prev.phone || fresh.guest.phone || "", holder_name: prev.holder_name || storedName }));
      setFormMsg("");
      setMsg(`Saved. Dear ${storedName} — your name is saved and on your invitation photo. Refresh and it will still be here.`);
    } catch {
      const line = "Not saved — check your connection and tap Save again. Your name above is only a preview until it saves.";
      setFormMsg(line); setMsg(line);
    } finally { setSaving(false); }
  }

  async function submitPayout(e: any) {
    e.preventDefault();
    if (requesting) return;
    setRequesting(true);
    try {
      const res = await fetchJson(`/api/invite/${encodeURIComponent(token)}/payout`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pay),
      }, "Request was NOT sent — please try again.");
      const d = res.data;
      if (!res.ok || !d.payout?.id) {
        // A failed request must never read as "wait 5 minutes".
        setMsg(res.error || d.error || "Request was NOT sent — please try again.");
        return;
      }
      setMsg(d.message || "Request success — wait 5 minutes to get paid");
      load();
    } catch {
      setMsg("Could not send your request — check your connection and try again.");
    } finally { setRequesting(false); }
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
      filename: `invitation-${(displayName || "blank").trim().replace(/\s+/g, "-")}-${wedding.groom_name}-${wedding.bride_name}.png`,
    };
  }

  async function downloadPhoto() {
    if (downloading) return;
    setDownloading(true);
    try {
      let insetFailed = false;
      await downloadInvitationPhoto(photoOpts(() => { insetFailed = true; }));
      if (insetFailed) setMsg(INSET_ERROR_LINE);
    } catch (e: any) {
      setMsg(e?.message || "Could not download your invitation photo. Please try again.");
    } finally { setDownloading(false); }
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
        title: `${wedding.groom_name} & ${wedding.bride_name} — ${SITE_NAME} Invitation`,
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
        <p className="eyebrow">{SITE_NAME} Invitation</p>
        <h1>{wedding.groom_name} <em>&amp;</em> {wedding.bride_name}</h1>
        <p className="muted">{wedding.message}</p>
        {msg && <p className="admin-msg" role="status">{msg}</p>}
      </section>

      {/* Design photo + bottom strip */}
      <div className="card invite-card">
        {weddingPhoto(wedding) ? (
          <div className="invite-photo-wrap">
            <img loading="lazy" decoding="async" className="design-photo" src={weddingPhoto(wedding) as string} alt={`${wedding.bride_name} and ${wedding.groom_name} invitation design`} />
            {couplePhoto(wedding) && (
              <img loading="lazy" decoding="async"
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
            <figure>{doorQr ? <img loading="lazy" decoding="async" className="qr" src={doorQr} alt="Door pass scan" /> : <span className="qr-placeholder" aria-hidden="true" />}<figcaption>1 · Door pass</figcaption></figure>
            <figure>{payQr ? <img loading="lazy" decoding="async" className="qr" src={payQr} alt="Get paid scan" /> : <span className="qr-placeholder" aria-hidden="true" />}
              <figcaption>2 · Get paid{wedding.payment_open ? "" : " · Secure"}</figcaption></figure>
          </div>
          <p style={{ marginBottom: 0 }}>Code: {guest.code}</p>
        </div>
      </div>

      <p className="center">
        <button className="btn" onClick={sharePhoto} disabled={sharing}>
          {sharing ? "Making your photo…" : "Share my invitation"}
        </button>{" "}
        <button className="btn btn-ghost" onClick={downloadPhoto} disabled={downloading}>{downloading ? "Making photo…" : "Download invitation photo"}</button>{" "}
        <button className="btn btn-ghost" onClick={() => setShowRoute(!showRoute)} aria-expanded={showRoute}>{showRoute ? "Hide route" : "How to get there"}</button>
      </p>

      {showRoute && (
        <section className="card">
          <h3>Route explanation</h3>
          <p>{wedding.route_explanation || `Head to ${wedding.venue}${wedding.location_text ? `, ${wedding.location_text}` : ""}. Show your Door pass scan at the entrance.`}</p>
          <p><a className="btn btn-small" href={wedding.maps_url} target="_blank" rel="noreferrer">Open in Google Maps</a></p>
        </section>
      )}

      <section className="center">
<GuestCountdown startsAt={wedding.starts_at} />
        {guest.checked_in_at && <p className="success">Checked in. Welcome!</p>}
      </section>

      {guest.claimed && guest.edit_locked && (
        <section className="card center">
          <h3>Your details are saved</h3>
          <p className="success">{guest.name} · {guest.phone}</p>
          <p className="muted">Your name and number are saved. Contact the organizer if something is wrong.</p>
          <p className="muted">Your name is on your invitation photo. Show scan 1 at the door.</p>
        </section>
      )}
      {!guest.claimed && guest.edit_locked && (
        <section className="card center">
          <h3>Your details are saved</h3>
          {(guest.name || guest.phone) && <p className="success">{guest.name}{guest.phone ? ` · ${guest.phone}` : ""}</p>}
          <p className="muted">Your name and number are saved. Contact the organizer if something is wrong.</p>
        </section>
      )}
      {!guest.edit_locked && (
        <form className="card" onSubmit={claim}>
          <h3>Your details</h3>
          <p className="muted">Enter your name and number once — then they are saved and locked. Your name goes on your invitation photo. Your photo and number stay private — never on the photo.</p>
          {!guest.claimed && (guest.name || guest.phone) && (
            <p className="muted">The organizer already saved your {guest.name && guest.phone ? "name and number" : guest.name ? "name" : "number"} below. Check it, add your photo if you like, then tap Save.</p>
          )}
          <label htmlFor="guest-name">Your name</label>
          <input id="guest-name" autoComplete="name" required value={name} readOnly={!guest.claimed && !!guest.name} onChange={(e) => setName(e.target.value)} placeholder="Dear your name" />
          <label htmlFor="guest-phone">Your phone</label>
          <input id="guest-phone" autoComplete="tel" inputMode="tel" required value={phone} readOnly={!guest.claimed && !!guest.phone} onChange={(e) => setPhone(e.target.value)} placeholder="+252 61 000 0000" />
          <label htmlFor="guest-photo">Your photo (optional)</label>
          <input id="guest-photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading}
                 onChange={(e) => e.target.files?.[0] && uploadGuestPhoto(e.target.files[0])} />
          {uploading && <p className="muted" role="status">Uploading your photo…</p>}
          {formMsg && <p className="error" role="alert">{formMsg}</p>}
          {!formMsg && name.trim() && !guest.claimed && (
            <p className="muted" role="status">Preview only — tap Save and your name is saved on your invitation for good.</p>
          )}
          <p className="center"><button className={`btn${saving ? " btn-spinner" : ""}`} disabled={saving || uploading}>{saving ? "Saving…" : "Save"}</button></p>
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
            <label htmlFor="pay-phone">Phone number</label>
            <input id="pay-phone" autoComplete="tel" inputMode="tel" required value={pay.phone || ""} onChange={(e) => setPay({ ...pay, phone: e.target.value })} placeholder="+252 61 000 0000" />
            <label htmlFor="pay-holder">Phone holder name</label>
            <input id="pay-holder" autoComplete="name" required value={pay.holder_name || ""} onChange={(e) => setPay({ ...pay, holder_name: e.target.value })} />
            <label htmlFor="pay-type">Payment type</label>
            <select id="pay-type" value={pay.payment_type} onChange={(e) => setPay({ ...pay, payment_type: e.target.value })}>
              <option>EVC Plus</option><option>eDahab</option><option>Jeeb</option>
            </select>
            <p className="center"><button className={`btn${requesting ? " btn-spinner" : ""}`} disabled={requesting}>{requesting ? "Sending request…" : "Request payment"}</button></p>
          </form>
        ) : (
          <p className="muted">We will open it at the wedding. Keep your invitation safe.</p>
        )}
      </section>

      </main>
  );
}

/** Ticks every second WITHOUT re-rendering the whole invitation page. */
function GuestCountdown({ startsAt }: { startsAt?: string | null }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = Math.max(0, (safeTime(startsAt) ?? now) - now);
  const days = Math.floor(diff / 864e5), hours = Math.floor(diff / 36e5) % 24,
        mins = Math.floor(diff / 6e4) % 60, secs = Math.floor(diff / 1e3) % 60;
  return (
    <div className="countdown" aria-label="Countdown to the wedding">
      <div><b>{days}</b>days</div><div><b>{hours}</b>hours</div>
      <div><b>{mins}</b>mins</div><div><b>{secs}</b>secs</div>
    </div>
  );
}
