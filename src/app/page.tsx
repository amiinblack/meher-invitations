"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArchArtwork, QrArt, Icon, type ArtVariant } from "@/components/Artwork";

type Wedding = any;

const PERMANENT: Wedding[] = [
  { id: "nafisa-sultan", groom_name: "Sultan", bride_name: "Nafisa", starts_at: "2026-08-14T16:00:00", venue: "Safaari Grand Wedding Hall", location_text: "Maka Al-Mukarama Road, Mogadishu", design_photo_url: "/designs/design-1-nafisa-sultan.webp", route_explanation: "Safaari Grand Wedding Hall is on Maka Al-Mukarama Road in central Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { id: "hodan-ahmed", groom_name: "Ahmed", bride_name: "Hodan", starts_at: "2026-08-22T16:00:00", venue: "Jazeera Palace Hotel", location_text: "Airport Road, Mogadishu", design_photo_url: "/designs/design-2-hodan-ahmed.webp", route_explanation: "Jazeera Palace Hotel is on Airport Road, Mogadishu, near Aden Adde International Airport. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { id: "fadumo-yusuf", groom_name: "Yusuf", bride_name: "Fadumo", starts_at: "2026-09-04T16:00:00", venue: "Decale Hotel", location_text: "Airport Road, Mogadishu", design_photo_url: "/designs/design-3-fadumo-yusuf.webp", route_explanation: "Decale Hotel is on Airport Road in Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
  { id: "amina-khalid", groom_name: "Khalid", bride_name: "Amina", starts_at: "2026-09-12T16:00:00", venue: "SYL Hotel", location_text: "Airport Road, Mogadishu", design_photo_url: "/designs/design-4-amina-khalid.webp", route_explanation: "SYL Hotel is on Airport Road in Mogadishu. Arrive a little early, keep your invitation link open, and show scan 1 at the entrance to be welcomed in by name." },
];

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
    hour: "numeric", minute: "2-digit",
  });
}
function fmtShort(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit",
  });
}
function variantFor(w: Wedding): ArtVariant {
  const s = String(w?.design_style || "").toLowerCase();
  if (s.includes("ivory")) return "ivory";
  if (s.includes("blush")) return "blush";
  if (s.includes("midnight")) return "midnight";
  if (s.includes("emerald") || s.includes("coastal")) return "emerald";
  return "maroon";
}
function mapsHref(w: Wedding) {
  const dest =
    w.venue_lat != null && w.venue_lng != null
      ? `${w.venue_lat},${w.venue_lng}`
      : encodeURIComponent([w.venue, w.location_text].filter(Boolean).join(", "));
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}

const DESIGNS: { key: string; name: string; variant: ArtVariant; photo: string; blurb: string }[] = [
  { key: "maroon", photo: "/designs/design-1-nafisa-sultan.webp", name: "Maroon", variant: "maroon", blurb: "Deep maroon, cream arch and gold — the classic meher look." },
  { key: "ivory-gold", photo: "/designs/design-2-hodan-ahmed.webp", name: "Ivory Gold", variant: "ivory", blurb: "Soft ivory with gold roses, light and elegant." },
  { key: "blush-rose", photo: "/designs/design-3-fadumo-yusuf.webp", name: "Blush Rose", variant: "blush", blurb: "Blush pink roses for a gentle, romantic invitation." },
  { key: "midnight", photo: "/designs/design-4-amina-khalid.webp", name: "Midnight", variant: "midnight", blurb: "Midnight blue and gold, calm and premium." },
];

const JOURNEY = [
  { icon: "link", title: "Receive your link", text: "Your personal invitation arrives as one private link — made for you alone, with your name on the photo." },
  { icon: "pen", title: "Fill in your details", text: "Add your name and phone once. Your name joins the invitation photo; your photo and number stay private." },
  { icon: "door", title: "Check in at the door", text: "Show scan 1 at the hall and be welcomed in by name — no lists, no confusion at the entrance." },
  { icon: "phone", title: "Submit payment details", text: "When we open it at the wedding, send your phone, holder name and EVC Plus, eDahab or Jeeb." },
  { icon: "clock", title: "Wait 5 minutes", text: "Request success — wait 5 minutes to get paid. The family holds the money safely until we pay you." },
  { icon: "wallet", title: "Paid", text: "Your sooryo arrives in full, paid by us. Payment secure — no one leaves until paid." },
];

export default function Home() {
  const router = useRouter();
  const [weddings, setWeddings] = useState<Wedding[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [routeFor, setRouteFor] = useState<string | null>(null);
  const [detailFor, setDetailFor] = useState<any>(null);
  const [code, setCode] = useState("");
  const [codeMsg, setCodeMsg] = useState("");
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    fetch("/api/weddings")
      .then((r) => r.json())
      .then((d) => (d.error ? setError(d.error) : setWeddings(d.weddings || [])))
      .catch(() => setError("Could not load weddings"))
      .finally(() => setLoaded(true));
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const allWeddings = useMemo(() => {
    const key = (w: any) => `${String(w.groom_name).trim().toLowerCase()}&${String(w.bride_name).trim().toLowerCase()}`;
    const seen = new Set<string>();
    const db = weddings.filter((w) => { const k = `${key(w)}|${new Date(w.starts_at).getTime()}`; if (seen.has(k)) return false; seen.add(k); return true; });
    const names = new Set(db.map(key));
    const permanent = PERMANENT.filter((w) => !names.has(key(w)));
    return [...db, ...permanent].sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  }, [weddings]);

  const current = useMemo(() => {
    const upcoming = allWeddings.filter((w) => new Date(w.starts_at).getTime() > now);
    return upcoming[0] || allWeddings[0] || PERMANENT[0];
  }, [allWeddings, now]);

  const diff = current ? Math.max(0, new Date(current.starts_at).getTime() - now) : 0;
  const cd = {
    days: Math.floor(diff / 864e5),
    hours: Math.floor(diff / 36e5) % 24,
    mins: Math.floor(diff / 6e4) % 60,
    secs: Math.floor(diff / 1e3) % 60,
  };

  function findInvitation(e: any) {
    e.preventDefault();
    const raw = code.trim();
    if (!raw) return setCodeMsg("Paste your invitation link, or type your code.");
    const fromLink = raw.match(/\/invite\/([^/?#\s]+)/);
    const token = fromLink ? fromLink[1] : raw.replace(/\s+/g, "");
    if (token.length < 6) return setCodeMsg("That looks too short — paste the full link we sent you.");
    router.push(`/invite/${encodeURIComponent(token)}`);
  }

  return (
    <main>
      {/* ================= HERO ================= */}
      <section className="home-hero">
        <div className="wrap-wide hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Digital Meher Invitations</p>
            <h1 className="hero-h1">
              <span className="line">One invitation.</span>
              <span className="line"><em>Two scans.</em></span>
              <span className="line">A calmer meher day.</span>
            </h1>
            <p className="hero-para">
              Every guest receives a personal photo invitation with two scans — 1 · Door to be
              welcomed in by name and 2 · Get paid to receive their sooryo on EVC Plus, eDahab or
              Jeeb. We pay every guest ourselves: the family holds the money safely until we pay
              them, so no one leaves until paid — and no one leaves with 2 people&apos;s money.
            </p>
            <div className="hero-actions">
              <Link className="btn" href="/order">Order for your meher</Link>
              <a className="btn btn-ghost" href="#how-it-works">See how it works</a>
            </div>
            <div className="trust-row">
              <span><Icon name="user" size={18} /> Your invitation, only for you</span>
              <span><Icon name="shield" size={18} /> Payment secure</span>
              <span><Icon name="heart" size={18} /> No one leaves until paid</span>
            </div>

            {current && (
              <div className="current-wedding">
                <div className="cw-names">{current.groom_name} &amp; {current.bride_name}</div>
                <div className="cw-meta">{fmtDate(current.starts_at)} · {current.venue}</div>
                <div className="countdown" aria-label="Countdown to the wedding">
                  <div><b>{cd.days}</b>days</div>
                  <div><b>{cd.hours}</b>hours</div>
                  <div><b>{cd.mins}</b>mins</div>
                  <div><b>{cd.secs}</b>secs</div>
                </div>
              </div>
            )}
          </div>

          <div className="hero-art">
            <div className="arch-card">
              {current?.design_photo_url ? (
                <img className="art" src={current.design_photo_url} alt="Invitation design" />
              ) : current?.couple_photo_url ? (
                <img className="art" src={current.couple_photo_url} alt="The couple" />
              ) : (
                <ArchArtwork variant={current ? variantFor(current) : "maroon"} className="art" />
              )}
              <div className="arch-fade">
                <div className="af-eyebrow">Meher &amp; Wedding Invitation</div>
                <div className="af-names">
                  {`${current.bride_name} & ${current.groom_name}`}
                </div>
                <div className="af-meta">
                  {`${fmtShort(current.starts_at)} · ${current.venue}`}
                </div>
              </div>
            </div>

            <div className="float-badge badge-door">
              <span className="fb-icon"><Icon name="check" size={20} /></span>
              <span><b>Checked in</b><small>at the door</small></span>
            </div>
            <div className="float-badge badge-paid">
              <span className="fb-icon"><Icon name="wallet" size={20} /></span>
              <span><b>Sooryo · Paid</b><small>paid by us, in full</small></span>
            </div>

            <div className="qr-cards">
              <div className="qr-card">
                <QrArt seed={3} className="qr-art" />
                <b>1 · Door</b>
                <small>Entry check-in</small>
              </div>
              <div className="qr-card">
                <QrArt seed={7} className="qr-art" />
                <b>2 · Get paid</b>
                <small>Payment secure</small>
              </div>
            </div>
            <p className="hero-caption">
              Made for you alone — your welcome at the door and your sooryo, safe in your hands.
            </p>
          </div>
        </div>
      </section>

      {/* ================= WALLET CHIPS ================= */}
      <div className="wallet-row" aria-label="Payment wallets">
        <span className="wallet-chip"><i /><b>EVC Plus</b><span>Hormuud</span></span>
        <span className="wallet-chip"><i /><b>eDahab</b><span>Somtel</span></span>
        <span className="wallet-chip"><i /><b>Jeeb</b><span>Somnet</span></span>
      </div>

      {/* ================= WEDDINGS COMING UP ================= */}
      <section className="section" id="weddings">
        <div className="wrap-wide">
          <div className="center">
            <p className="eyebrow center-eyebrow">Weddings Coming Up</p>
            <h2 className="h2">Different weddings, <em>each one its own</em></h2>
            <p className="lede">
              Every wedding has its own guests, its own door and its own sooryo money. Your
              invitation opens only your wedding — payment secure, no one leaves until paid, and
              no one leaves with 2 people&apos;s money.
            </p>
          </div>

          {error && <p className="error center" style={{ marginTop: 28 }}>{error}</p>}


          <div className="wedding-grid">
            {allWeddings.map((w) => (
              <article className="wedding-card clickable" key={w.id} onClick={() => setDetailFor(w)} role="button" tabIndex={0} aria-label={`See wedding details for ${w.bride_name} and ${w.groom_name}`} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setDetailFor(w); } }}>
                <div className="wc-art">
                  {w.design_photo_url ? (
                    <img src={w.design_photo_url} alt="Invitation design" />
                  ) : w.couple_photo_url ? (
                    <img src={w.couple_photo_url} alt="The couple" />
                  ) : (
                    <ArchArtwork variant={variantFor(w)} />
                  )}
                </div>
                <div className="wc-body">
                  <h3>{w.bride_name} &amp; {w.groom_name}</h3>
                  <p className="wc-meta">
                    {fmtDate(w.starts_at)} · {Math.max(0, Math.ceil((new Date(w.starts_at).getTime() - now) / 864e5))} days to go
                    <br />{w.venue}{w.location_text ? ` · ${w.location_text}` : ""}
                  </p>
                  <p className="muted" style={{margin:"0 0 12px",fontSize:".9rem"}}>Tap the card to see wedding details</p>
                  <div className="wc-actions">
                    <button className="btn btn-small" onClick={(e) => { e.stopPropagation(); setDetailFor(w); }}>
                      View details
                    </button>{" "}
                    <button
                      className="btn btn-ghost btn-small"
                      onClick={(e) => { e.stopPropagation(); setRouteFor(routeFor === w.id ? null : w.id); }}
                      aria-expanded={routeFor === w.id}
                    >
                      <Icon name="pin" size={16} /> How to get there
                    </button>
                  </div>
                  {routeFor === w.id && (
                    <div className="route-panel">
                      <h4>Route explanation</h4>
                      {w.route_explanation ? (
                        <p className="muted" style={{ margin: 0 }}>{w.route_explanation}</p>
                      ) : (
                        <ol>
                          <li>Head to {w.venue}{w.location_text ? `, ${w.location_text}` : ""}.</li>
                          <li>Arrive a little early and keep your invitation link open on your phone.</li>
                          <li>At the entrance, show scan 1 · Door and be welcomed in by name.</li>
                        </ol>
                      )}
                      <a className="btn btn-small" target="_blank" rel="noreferrer" href={mapsHref(w)}>
                        Open in Google Maps
                      </a>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>


      {detailFor && (
        <div className="modal-overlay" onClick={() => setDetailFor(null)} role="dialog" aria-modal="true" aria-label="Wedding details">
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setDetailFor(null)} aria-label="Close wedding details">×</button>
            {(detailFor.design_photo_url || detailFor.couple_photo_url) && (
              <img className="modal-photo" src={detailFor.design_photo_url || detailFor.couple_photo_url} alt={`${detailFor.bride_name} and ${detailFor.groom_name}`} />
            )}
            <div className="modal-body">
              <p className="eyebrow">Meher &amp; Wedding</p>
              <h3>{detailFor.bride_name} &amp; {detailFor.groom_name}</h3>
              <p><b>Date &amp; time:</b> {fmtDate(detailFor.starts_at)}</p>
              <p><b>Countdown:</b> {Math.max(0, Math.floor((new Date(detailFor.starts_at).getTime() - now) / 864e5))} days, {Math.max(0, Math.floor((new Date(detailFor.starts_at).getTime() - now) / 36e5) % 24)} hours to go</p>
              <p><b>Venue:</b> {detailFor.venue}</p>
              {detailFor.location_text && <p><b>Location:</b> {detailFor.location_text}</p>}
              {detailFor.message && <p className="muted">{detailFor.message}</p>}
              <h4>How to get there</h4>
              {detailFor.route_explanation ? (
                <p className="muted">{detailFor.route_explanation}</p>
              ) : (
                <ol>
                  <li>Head to {detailFor.venue}{detailFor.location_text ? `, ${detailFor.location_text}` : ""}.</li>
                  <li>Arrive a little early and keep your invitation link open on your phone.</li>
                  <li>At the entrance, show scan 1 · Door and be welcomed in by name.</li>
                </ol>
              )}
              <p className="muted">Payment secure — no one leaves until paid, and no one leaves with 2 people&apos;s money.</p>
              <div className="modal-switch" aria-label="Switch wedding">
                {allWeddings.map((x) => (
                  <button key={x.id} className={x.id === detailFor.id ? "btn btn-small" : "btn btn-ghost btn-small"}
                    onClick={() => setDetailFor(x)}>
                    {x.bride_name} &amp; {x.groom_name}
                  </button>
                ))}
              </div>
              <p style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                <a className="btn" target="_blank" rel="noreferrer" href={mapsHref(detailFor)}>Open in Google Maps</a>
                <button className="btn btn-ghost" onClick={() => setDetailFor(null)}>Back to weddings list</button>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================= TWO SCANS ================= */}
      <section className="section section-pale" id="how-it-works">
        <div className="wrap-wide">
          <div className="center">
            <p className="eyebrow center-eyebrow">Our Step Ahead</p>
            <h2 className="h2">Two scans, <em>one invitation</em></h2>
            <p className="lede">
              Others only move money. Ours welcomes every guest by name and makes sure every
              sooryo reaches its rightful guest — no one leaves until paid, and no one leaves
              with 2 people&apos;s money.
            </p>
          </div>

          <div className="scan-grid">
            <article className="scan-card">
              <div className="scan-num">1</div>
              <h3>The door scan</h3>
              <p>Your welcome, by name. Scan 1 is checked at the hall door, so the right guests come in and the day stays calm.</p>
              <ul className="check-list">
                <li><Icon name="check" size={19} /> Personal to you — your invitation opens only your wedding</li>
                <li><Icon name="check" size={19} /> Checked in by name, no paper lists at the door</li>
                <li><Icon name="check" size={19} /> Your place is saved before you arrive</li>
              </ul>
            </article>
            <article className="scan-card" id="get-paid">
              <div className="scan-num">2</div>
              <h3>The get-paid scan</h3>
              <p>Your sooryo, paid by us. The family holds the money safely until we pay every guest ourselves.</p>
              <ul className="check-list">
                <li><Icon name="check" size={19} /> EVC Plus, eDahab or Jeeb — your choice</li>
                <li><Icon name="check" size={19} /> One sooryo per guest, paid in full</li>
                <li><Icon name="check" size={19} /> Payment secure — no one leaves until paid</li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* ================= GUEST JOURNEY ================= */}
      <section className="section">
        <div className="wrap-wide">
          <div className="center">
            <p className="eyebrow center-eyebrow">Guest Journey</p>
            <h2 className="h2">From link to <em>paid</em>, in six steps</h2>
            <p className="lede">Simple for every guest, calm for the family, fair for everyone.</p>
          </div>
          <div className="journey-grid">
            {JOURNEY.map((s, i) => (
              <article className="step-card" key={s.title}>
                <div className="step-top">
                  <span className="step-icon"><Icon name={s.icon} size={24} /></span>
                  <span className="step-no">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ================= DESIGNS + CODE LOOKUP ================= */}
      <section className="section section-pale" id="designs">
        <div className="wrap-wide">
          <div className="center">
            <p className="eyebrow center-eyebrow">Invitation Designs</p>
            <h2 className="h2">A design as beautiful <em>as the day</em></h2>
            <p className="lede">
              Choose a style, or bring your own design photo — we add the bottom strip with your
              two scans and each guest&apos;s name.
            </p>
          </div>

          <div className="design-grid">
            {DESIGNS.map((d) => (
              <article className="design-card" key={d.key}>
                <div className="design-arch"><img src={d.photo} alt={`${d.name} invitation design`} /></div>
                <h3>{d.name}</h3>
                <p>{d.blurb}</p>
                <Link className="btn btn-ghost btn-small" href={`/order?design=${d.key}`}>
                  Order this design
                </Link>
              </article>
            ))}
          </div>

          <div className="code-lookup" id="open-invitation">
            <div>
              <h3>Have a link or code?</h3>
              <p>
                Paste the personal invitation link we sent you, or type the code on your invitation, and open it — your
                door scan and your sooryo, safe in your hands.
              </p>
            </div>
            <form className="code-form" onSubmit={findInvitation}>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Paste your link or type your code"
                aria-label="Invitation link or code"
              />
              <button className="btn" type="submit">Find</button>
              {codeMsg && <p className="code-msg">{codeMsg}</p>}
            </form>
          </div>
        </div>
      </section>

      {/* ================= PAYMENT SECURE ================= */}
      <section className="section">
        <div className="wrap-wide">
          <div className="center">
            <p className="eyebrow center-eyebrow">Payment Secure</p>
            <h2 className="h2">No one leaves <em>until paid</em></h2>
            <p className="lede">
              We pay every guest ourselves. The family holds the money safely until we pay them —
              so every sooryo reaches its rightful guest.
            </p>
          </div>

          <div className="secure-grid">
            <article className="secure-card">
              <span className="step-icon"><Icon name="user" size={24} /></span>
              <h3>Only for you</h3>
              <p>Your invitation belongs to you alone and opens only your wedding — your door, your sooryo.</p>
            </article>
            <article className="secure-card">
              <span className="step-icon"><Icon name="shield" size={24} /></span>
              <h3>Payment secure</h3>
              <p>The money stays held safely by the family until we pay you ourselves, in full.</p>
            </article>
            <article className="secure-card">
              <span className="step-icon"><Icon name="door" size={24} /></span>
              <h3>Your place is saved</h3>
              <p>Checked in by name at the door, so your welcome and your sooryo are waiting for you.</p>
            </article>
            <article className="secure-card">
              <span className="step-icon"><Icon name="scale" size={24} /></span>
              <h3>Fair for everyone</h3>
              <p>One sooryo per guest — no one leaves with 2 people&apos;s money, and no one is forgotten.</p>
            </article>
          </div>

          <div className="stats-row">
            <div className="stat"><b>2</b><span>scans on every invitation</span></div>
            <div className="stat"><b>1</b><span>sooryo per guest</span></div>
            <div className="stat"><b>5 min</b><span>from request to paid</span></div>
          </div>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap-wide">
          <div className="cta-band">
            <p className="eyebrow">Start Today</p>
            <h2>Your meher, your guests, one personal link each.</h2>
            <p>
              Order for your meher and every guest is welcomed by name and paid their sooryo
              secure. No one leaves until paid.
            </p>
            <div className="hero-actions" style={{ justifyContent: "center" }}>
              <Link className="btn" href="/order">Order for your meher</Link>
              <a className="btn btn-ghost" href="#open-invitation">Open my invitation</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
