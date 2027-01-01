import type { Metadata } from "next";
import Link from "next/link";
import { ArchArtwork, QrArt, Icon } from "@/components/Artwork";
import { InvitationFinder } from "@/components/WeddingInvitations";
import GateCard from "@/components/GateCard";
import AdminWeddingsSection from "@/components/AdminWeddingsSection";
import { SITE_NAME, SITE_TAGLINE, siteOrigin } from "@/lib/brand";

/**
 * Homepage = public gate + SEO marketing (§9.4), server-rendered so
 * crawlers and no-JS visitors see the full public page. The auth card
 * and (admin-only) Weddings Coming Up are client islands; no wedding
 * data is in this page, its HTML, or any request it makes before the
 * server verifies admin. Signed-in admin sees this exact marketing
 * page plus the admin card and weddings (§9.5) — no cloaking.
 */
const DESCRIPTION =
  `${SITE_NAME} gives every meher guest a personal invitation with two scans: welcomed by name at the door, and paid their sooryo secure. No one leaves until paid.`;

export const metadata: Metadata = {
  title: {
    absolute: `${SITE_NAME} — Somali Meher Wedding Invitations | Door Check-In & Guest Sooryo`,
  },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: `${SITE_NAME} — Somali Meher Wedding Invitations | Door Check-In & Guest Sooryo`,
    description: DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — ${SITE_TAGLINE}` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Somali Meher Wedding Invitations`,
    description: DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — ${SITE_TAGLINE}` }],
  },
};

const DESIGNS = [
  { key: "maroon", photo: "/designs/design-maroon.webp", name: "Maroon", blurb: "Deep maroon, cream arch and gold — the classic meher look." },
  { key: "ivory-gold", photo: "/designs/design-ivory-gold.webp", name: "Ivory Gold", blurb: "Soft ivory with gold roses, light and elegant." },
  { key: "blush-rose", photo: "/designs/design-blush-rose.webp", name: "Blush Rose", blurb: "Blush pink roses for a gentle, romantic invitation." },
  { key: "midnight", photo: "/designs/design-midnight.webp", name: "Midnight", blurb: "Midnight blue and gold, calm and premium." },
];

const JOURNEY = [
  { icon: "link", title: "Receive your link", text: "Your personal invitation arrives as one private link — made for you alone, with your name on the photo." },
  { icon: "pen", title: "Fill in your details", text: "Add your name and phone once. Your name joins the invitation photo; your photo and number stay private." },
  { icon: "door", title: "Check in at the door", text: "Show scan 1 at the hall and be welcomed in by name — no lists, no confusion at the entrance." },
  { icon: "phone", title: "Submit payment details", text: "When we open it at the wedding, send your phone, holder name and EVC Plus, eDahab or Jeeb." },
  { icon: "clock", title: "Wait 5 minutes", text: "Request success — wait 5 minutes to get paid. The family holds the money safely until we pay you." },
  { icon: "wallet", title: "Paid", text: "Your sooryo arrives in full, paid by us. Payment secure — no one leaves until paid." },
];

/** Visible FAQ — structured data below mirrors this word-for-word (§9.9). */
const FAQ = [
  {
    q: "How does a guest get their invitation?",
    a: "Each guest receives one personal link with their name on the invitation photo. That link opens only their wedding — their door pass and their sooryo, safe in their hands.",
  },
  {
    q: "How are guests paid their sooryo?",
    a: "Payment secure. The family holds the money safely until we pay every guest ourselves on EVC Plus, eDahab or Jeeb. No one leaves until paid, and no one leaves with 2 people's money.",
  },
  {
    q: "Do guests need to sign in?",
    a: "No. Guests open their personal link — no account, no password. Only the admin signs in, with Google.",
  },
  {
    q: `How do we order ${SITE_NAME} for our meher?`,
    a: "Tap Order for your meher, choose a design or bring your own design photo, and tell us your names, hall and how many guests. We will contact you to arrange everything.",
  },
];

function structuredData() {
  const origin = siteOrigin();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${origin}/#organization`,
        name: SITE_NAME,
        url: `${origin}/`,
        logo: `${origin}/icon-512.png`,
      },
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        name: SITE_NAME,
        url: `${origin}/`,
        publisher: { "@id": `${origin}/#organization` },
      },
      {
        "@type": "Service",
        "@id": `${origin}/#service`,
        name: `${SITE_NAME} meher wedding invitations`,
        serviceType: "Somali meher wedding invitation with door check-in and guest sooryo payment",
        description:
          "Every guest receives a personal photo invitation with two scans: welcomed by name at the door, and paid their sooryo secure. The family holds the money safely until we pay every guest ourselves. No one leaves until paid.",
        provider: { "@id": `${origin}/#organization` },
        areaServed: { "@type": "City", name: "Mogadishu, Somalia" },
        url: `${origin}/order`,
      },
      {
        "@type": "FAQPage",
        "@id": `${origin}/#faq`,
        mainEntity: FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

export default function Home() {
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData()) }}
      />

      {/* ================= HERO + ADMIN GATE ================= */}
      <section className="home-hero">
        <div className="wrap-wide hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">{SITE_NAME} · Digital Meher Invitations</p>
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
          </div>

          <div className="hero-side">
            <GateCard returnTo="/" showAdminCard />
            <div className="hero-art">
              <div className="arch-card">
                <ArchArtwork variant="emerald" className="art" />
                <div className="arch-fade">
                  <div className="af-eyebrow">{SITE_NAME} Invitation</div>
                  <div className="af-names">One invitation · Two scans</div>
                  <div className="af-meta">Welcomed by name · Paid secure</div>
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
        </div>
      </section>

      {/* ================= WALLET CHIPS ================= */}
      <div className="wallet-row" aria-label="Payment wallets">
        <span className="wallet-chip"><i /><b>EVC Plus</b><span>Hormuud</span></span>
        <span className="wallet-chip"><i /><b>eDahab</b><span>Somtel</span></span>
        <span className="wallet-chip"><i /><b>Jeeb</b><span>Somnet</span></span>
      </div>

      {/* Admin only: Weddings Coming Up (renders/fetches nothing otherwise) */}
      <AdminWeddingsSection />

      {/* ================= TWO SCANS ================= */}
      <section className="section section-pale" id="how-it-works">
        <div className="wrap-wide">
          <div className="center">
            <p className="eyebrow center-eyebrow">How It Works</p>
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

      {/* ================= DESIGNS (styles only) ================= */}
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
                <div className="design-arch">
                  <img
                    loading="lazy"
                    decoding="async"
                    width={800}
                    height={1000}
                    src={d.photo}
                    alt={`${d.name} meher invitation design`}
                  />
                </div>
                <h3>{d.name}</h3>
                <p>{d.blurb}</p>
                <Link className="btn btn-ghost btn-small" href={`/order?design=${d.key}`}>
                  Order this design
                </Link>
              </article>
            ))}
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

      {/* ================= INVITATION FINDER ================= */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap-wide">
          <InvitationFinder variant="band" />
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section className="section section-pale" id="faq">
        <div className="wrap-wide">
          <div className="center">
            <p className="eyebrow center-eyebrow">Questions</p>
            <h2 className="h2">Good to <em>know</em></h2>
          </div>
          <div className="faq-list">
            {FAQ.map((f) => (
              <details className="faq-item" key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="section">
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
