"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArchArtwork, QrArt, Icon, type ArtVariant } from "@/components/Artwork";
import {
  PERMANENT_WEDDINGS,
  InvitationFinder,
  WeddingCards,
  WeddingCardsSkeleton,
  fmtDate,
  fmtShort,
  useWeddings,
  variantFor,
} from "@/components/WeddingInvitations";
import { weddingPhoto, safeTime } from "@/lib/wedding-shared";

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

/** Live countdown — ticks every second WITHOUT re-rendering the page. */
function Countdown({ startsAt }: { startsAt?: string | null }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = Math.max(0, (safeTime(startsAt) ?? now) - now);
  const cd = {
    days: Math.floor(diff / 864e5),
    hours: Math.floor(diff / 36e5) % 24,
    mins: Math.floor(diff / 6e4) % 60,
    secs: Math.floor(diff / 1e3) % 60,
  };
  return (
    <div className="countdown" aria-label="Countdown to the wedding">
      <div><b>{cd.days}</b>days</div>
      <div><b>{cd.hours}</b>hours</div>
      <div><b>{cd.mins}</b>mins</div>
      <div><b>{cd.secs}</b>secs</div>
    </div>
  );
}

export default function Home() {
  const { allWeddings, loaded, error, now } = useWeddings();

  // Hero wedding is chosen ONCE after load and then locked by id — the
  // photo/names never swap while the page is open or on the 1s tick.
  // Until load finishes a skeleton holds the space (no wrong photo flash).
  const [heroId, setHeroId] = useState<string>("");
  useEffect(() => {
    if (!loaded || heroId) return;
    const t = Date.now();
    const upcoming = allWeddings.find((w) => (safeTime(w.starts_at) ?? 0) > t);
    const pick = upcoming || allWeddings[0] || PERMANENT_WEDDINGS[0];
    if (pick?.id) setHeroId(String(pick.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);
  const current = useMemo(
    () => (heroId ? allWeddings.find((w) => String(w.id) === heroId) : undefined),
    [allWeddings, heroId]
  );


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

            {!current && (
              <div className="current-wedding hero-skeleton" aria-hidden="true">
                <div className="cw-names">&nbsp;</div>
                <div className="cw-meta">Loading invitations…</div>
              </div>
            )}
            {current && (
              <div className="current-wedding">
                <div className="cw-names">{current.groom_name} &amp; {current.bride_name}</div>
                <div className="cw-meta">{fmtDate(current.starts_at)} · {current.venue}</div>
                <Countdown startsAt={current.starts_at} />
              </div>
            )}
          </div>

          <div className="hero-art">
            <div className="arch-card">
              {!current ? (
                <div className="art hero-skeleton" aria-label="Loading invitation" />
              ) : weddingPhoto(current) ? (
                <img className="art" src={weddingPhoto(current) as string} alt="Invitation design" fetchPriority="high" decoding="async" />
              ) : (
                <ArchArtwork variant={variantFor(current)} className="art" />
              )}
              {current && (
                <div className="arch-fade">
                  <div className="af-eyebrow">Meher &amp; Wedding Invitation</div>
                  <div className="af-names">
                    {`${current.bride_name} & ${current.groom_name}`}
                  </div>
                  <div className="af-meta">
                    {`${fmtShort(current.starts_at)} · ${current.venue}`}
                  </div>
                </div>
              )}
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
                <small>Entry check-in · illustration</small>
              </div>
              <div className="qr-card">
                <QrArt seed={7} className="qr-art" />
                <b>2 · Get paid</b>
                <small>Payment secure · illustration</small>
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


          {loaded ? <WeddingCards weddings={allWeddings} now={now} /> : <WeddingCardsSkeleton />}
        </div>
      </section>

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
                <div className="design-arch"><img loading="lazy" decoding="async" src={d.photo} alt={`${d.name} invitation design`} /></div>
                <h3>{d.name}</h3>
                <p>{d.blurb}</p>
                <Link className="btn btn-ghost btn-small" href={`/order?design=${d.key}`}>
                  Order this design
                </Link>
              </article>
            ))}
          </div>

          <InvitationFinder variant="band" />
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
