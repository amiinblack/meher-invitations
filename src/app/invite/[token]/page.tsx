"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { downloadInvitationPhoto, shareInvitationPhoto, MAIN_PHOTO_ERROR_LINE } from "@/lib/invitation-photo";
import { mainInvitationPhoto, invitationDateVenueLine, fmtDateSafe, safeTime, normalizeSomaliPhone } from "@/lib/wedding-shared";
import MainInvitationPhoto from "@/components/MainInvitationPhoto";
import InvitationOverlay from "@/components/InvitationOverlay";
import { fetchJson } from "@/lib/http";
import { SITE_NAME, inviteUrl } from "@/lib/brand";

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
      // Locked in the database (claimed + details_locked, checked in,
      // or past the edit-lock time): any stale "not saved / preview"
      // wording from an earlier tap is gone for good, and the inputs
      // mirror the saved row. Claimed but NOT locked means Admin
      // unlocked the details for a correction — that guest gets the
      // form again (below), so nothing is cleared or forced here.
      if (d.guest.edit_locked || (d.guest.claimed && d.guest.details_locked)) {
        setFormMsg("");
        setMsg((prev) => (prev.startsWith("Not saved") ? "" : prev));
        setName(d.guest.name || ""); setPhone(d.guest.phone || "");
      } else {
        // Unclaimed, or claimed + Admin-unlocked correction: prefill
        // from the database row, but never overwrite what the guest
        // is typing when the 20s/focus refresh lands.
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
    // Never carry a previous token's private scans into this one:
    // clear first, placeholders hold the space until these generate.
    setDoorQr(""); setPayQr("");
    const url = inviteUrl(token);
    // margin 4 = standard 4-module white quiet zone (spec §13.6),
    // inside the same 220px scan box on the composite photo.
    QRCode.toDataURL(url, { width: 320, margin: 4 })
      .then((v) => { if (!cancelled) setDoorQr(v); }).catch(() => {});
    QRCode.toDataURL(inviteUrl(token, "get-paid"), { width: 320, margin: 4 })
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
        <div className="main-photo-frame">
          <div className="skeleton invite-photo-skeleton" />
          <div className="invite-overlay-shade" />
          <div className="invite-overlay">
            <div className="invite-overlay-skeleton-line" style={{ width: "55%" }} />
            <div className="invite-overlay-skeleton-line" style={{ width: "70%", height: "3cqw", marginTop: "2.5cqw" }} />
            <div className="invite-overlay-scans">
              <figure><span className="invite-scan-card" /><figcaption>1 · Door pass</figcaption></figure>
              <figure><span className="invite-scan-card" /><figcaption>2 · Get paid</figcaption></figure>
            </div>
          </div>
        </div>
      </div>
      <p className="center muted">Loading your invitation…</p>
    </main>
  );

  const { guest, wedding, payout } = data;
  // Standing details system — exactly three states:
  //  1. Claimed + details_locked (or checked in / past edit-lock):
  //     calm saved card, read-only, no Save, no preview warning,
  //     overlay shows the saved database name.
  //  2. Claimed + details_locked=false (Admin unlocked): correction
  //     form prefilled from the saved row with a calm line; one Save
  //     relocks server-side and returns to the saved card. The overlay
  //     keeps the saved name until that Save succeeds — no preview.
  //  3. Unclaimed: the form, with the preview warning only before
  //     the first save; the overlay live-previews the typed name.
  // Phone never goes on the photo in any state.
  const correction = !!guest.claimed && !guest.details_locked && !guest.edit_locked;
  const savedLocked = !!guest.edit_locked || (!!guest.claimed && !!guest.details_locked);
  const displayName = (guest.claimed || savedLocked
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
    // Locked saved state: no Save, ever — the form is not even
    // rendered there; this guards a stale tap. A claimed guest Admin
    // unlocked (correction state) saves exactly once and relocks.
    if (saving || savedLocked) return;
    setSaving(true);
    setFormMsg("");
    // Snapshot exactly what is submitted (server trims + caps the name
    // at 120). "Saved" below is only ever shown when a FRESH GET
    // returns this same name + phone stored and locked — a locked row
    // holding somebody else's/older details is NOT this guest's save.
    const submittedName = name.trim().slice(0, 120);
    const submittedPhone = normalizeSomaliPhone(phone);
    const norm = (v: unknown) => String(v ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    const storedMatchesSubmission = (g: any) =>
      !!g && !!submittedName && !!submittedPhone &&
      norm(g.name) === norm(submittedName) &&
      normalizeSomaliPhone(String(g.phone || "")) === submittedPhone;
    const alreadySavedLine = (g: any) =>
      `Your details were not saved — this invitation is already saved${g?.name ? ` as Dear ${String(g.name).trim()}` : ""} with a different name or number. The name on your invitation above is the saved one. Contact the organizer if something is wrong.`;
    try {
      const res = await fetchJson(`/api/invite/${encodeURIComponent(token)}/claim`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, photo_url: photoUrl || null }),
      }, "Not saved — please tap Save again.");
      const d = res.data;
      if (!res.ok || d.error || !d.saved || !d.guest?.name) {
        const line = res.error || d.error || "Not saved — please tap Save again.";
        // A second/stale Save can land after the first one already
        // saved (or Admin locked the details): the server answers
        // "already saved". Reload the true state — it is this
        // guest's success ONLY if the stored details match this
        // submission (checked next); otherwise honest not-saved.
        const fresh = await load();
        if (fresh?.guest?.edit_locked || (fresh?.guest?.claimed && fresh?.guest?.details_locked)) {
          setFormMsg("");
          // Locked is only this guest's success when the stored
          // name + phone are the ones they just submitted. A
          // concurrent-claim winner / re-locked old details mean
          // THIS submission was not saved — say so honestly; the
          // overlay/saved card above already show the stored name,
          // so no preview wording anywhere.
          setMsg(storedMatchesSubmission(fresh.guest)
            ? `Saved. Dear ${String(fresh.guest.name || "").trim()} — your name is saved and on your invitation photo.`
            : alreadySavedLine(fresh.guest));
          return;
        }
        if (line.startsWith("Your name and number are saved")) {
          // The server's locked line also covers an admin-prefill
          // mismatch on a still-unclaimed row, and a failed fresh
          // GET confirms nothing — never repeat it as this guest's
          // success without the stored-match proof above.
          const honest = fresh
            ? "Not saved — the name or number may not match what the organizer saved for this invitation. Check them and tap Save again, or contact the organizer."
            : "Not saved yet — we could not confirm your name in the database. Please tap Save again.";
          setFormMsg(honest);
          setMsg(honest);
          return;
        }
        // Honest failure INSIDE the form, where the guest is looking;
        // keep the form and typed values for retry. The preview
        // sentence belongs only to an unclaimed guest before their
        // first save — a correction guest's overlay still shows their
        // saved name, so say that instead, never "preview".
        setFormMsg(guest.claimed
          ? `${line} Your saved name is still on your invitation above.`
          : `${line} Your name on the invitation above is only a preview until it saves.`);
        setMsg(line);
        return;
      }
      // Proof path: success only after a FRESH GET returns the
      // submitted name + phone stored and locked in the database —
      // never from the typed preview, and never from a locked row
      // holding different details. The overlay then shows exactly
      // what refresh/Admin/door will read.
      loadSeq.current++; // any older in-flight load must not overwrite this
      const fresh = await load();
      const storedName = String(fresh?.guest?.name || "").trim();
      if (!fresh || !fresh.guest?.claimed || !fresh.guest?.edit_locked || !storedMatchesSubmission(fresh.guest)) {
        // Locked under DIFFERENT details: this submission is not
        // the saved one — honest already-saved wording, no "Saved",
        // no preview sentence (the overlay shows the stored name).
        // Claimed but still unlocked / no fresh row is not proof.
        if (fresh?.guest?.edit_locked && storedName && !storedMatchesSubmission(fresh.guest)) {
          setFormMsg("");
          setMsg(alreadySavedLine(fresh.guest));
          return;
        }
        const line = "Not saved yet — we could not confirm your name in the database. Please tap Save again.";
        setFormMsg(line); setMsg(line);
        return;
      }
      setName(storedName); setPhone(fresh.guest.phone || "");
      setPay((prev: any) => ({ ...prev, phone: prev.phone || fresh.guest.phone || "", holder_name: prev.holder_name || storedName }));
      setFormMsg("");
      setMsg(`Saved. Dear ${storedName} — your name is saved and on your invitation photo. Refresh and it will still be here.`);
    } catch {
      const line = guest.claimed
        ? "Not saved — check your connection and tap Save again. Your saved name is still on your invitation above."
        : "Not saved — check your connection and tap Save again. Your name above is only a preview until it saves.";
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

  /** Composite invitation photo (§14.5): the one main photo with
      name + both private scans over its bottom. Guest photo/phone
      are NEVER drawn into it — name only. */
  function photoOpts(onMainPhotoError?: () => void) {
    // The file carries the SAVED database name only (placeholder
    // while blank) — never the typed-but-unsaved preview — so the
    // guest's download/WhatsApp file is identical to Admin's (§14.5).
    const savedName = String(guest.name || "").trim();
    return {
      onMainPhotoError,
      mainPhotoUrl: mainInvitationPhoto(wedding),
      groomName: wedding.groom_name,
      brideName: wedding.bride_name,
      startsAt: wedding.starts_at,
      venue: wedding.venue,
      dearName: savedName ? `Dear ${savedName}` : "Dear your name, you're invited",
      doorQr,
      payQr,
      paymentOpen: wedding.payment_open,
      filename: `invitation-${(savedName || "blank").replace(/\s+/g, "-")}-${wedding.groom_name}-${wedding.bride_name}.png`,
    };
  }

  async function downloadPhoto() {
    if (downloading) return;
    setDownloading(true);
    try {
      let mainPhotoFailed = false;
      await downloadInvitationPhoto(photoOpts(() => { mainPhotoFailed = true; }));
      if (mainPhotoFailed) setMsg(MAIN_PHOTO_ERROR_LINE);
    } catch (e: any) {
      setMsg(e?.message || "Could not download your invitation photo. Please try again.");
    } finally { setDownloading(false); }
  }

  /** Photo + link together in one share — no selecting a photo from the phone. */
  async function sharePhoto() {
    if (sharing) return;
    setSharing(true);
    try {
      const link = inviteUrl(token);
      const text =
        `My invitation to the meher of ${wedding.groom_name} & ${wedding.bride_name} ` +
        `on ${fmtDateSafe(wedding.starts_at)} at ${wedding.venue || ""}. My invitation link: ${link}`;
      let mainPhotoFailed = false;
      const result = await shareInvitationPhoto({
        ...photoOpts(() => { mainPhotoFailed = true; }),
        text,
        title: `${wedding.groom_name} & ${wedding.bride_name} — ${SITE_NAME} Invitation`,
        whatsappUrl: `https://wa.me/?text=${encodeURIComponent(text)}`,
      });
      if (mainPhotoFailed) setMsg(MAIN_PHOTO_ERROR_LINE);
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

      {/* The 9:16 photo is the whole invitation (§14): Dear-name,
          date · venue and both private scans over its bottom. */}
      <div className="card invite-card">
        <MainInvitationPhoto
          wedding={wedding}
          variant="guest"
          overlay={
            <InvitationOverlay
              dearName={dearName}
              dateVenue={invitationDateVenueLine(wedding.starts_at, wedding.venue)}
              scans={[
                { src: doorQr || null, label: "1 · Door pass", alt: "Door pass scan" },
                { src: payQr || null, label: `2 · Get paid${wedding.payment_open ? "" : " · Secure"}`, alt: "Get paid scan" },
              ]}
            />
          }
        />
      </div>
      <p className="invite-code">Code: {guest.code}</p>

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

      {savedLocked && (
        <section className="card">
          <h3 className="center">Your details are saved</h3>
          <p className="success center" role="status">
            {guest.name || guest.phone
              ? <>Saved. Your name and number are saved{guest.name ? ` — Dear ${guest.name}` : ""}.</>
              : "Your details are saved for this invitation."}
          </p>
          <label htmlFor="saved-guest-name">Your name</label>
          <input id="saved-guest-name" autoComplete="name" readOnly value={guest.name || ""} placeholder="Dear your name" />
          <label htmlFor="saved-guest-phone">Your phone</label>
          <input id="saved-guest-phone" autoComplete="tel" readOnly value={guest.phone || ""} placeholder="+252 61 000 0000" />
          <p className="muted center">Contact the organizer if something is wrong.</p>
          <p className="muted center">Your name is on your invitation photo. Show scan 1 at the door.</p>
        </section>
      )}
      {!savedLocked && (
        <form className="card" onSubmit={claim}>
          <h3>Your details</h3>
          {correction ? (
            <p className="success" role="status">Your details are saved{guest.name ? ` — Dear ${guest.name}` : ""}. The organizer opened them so you can correct your name or number below. Tap Save once and they are saved again.</p>
          ) : (
            <p className="muted">Enter your name and number once — then they are saved and locked. Your name goes on your invitation photo. Your photo and number stay private — never on the photo.</p>
          )}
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
          {!formMsg && name.trim() && !guest.claimed && !savedLocked && !correction && (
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
