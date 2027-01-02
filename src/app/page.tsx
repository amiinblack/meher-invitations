import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Artwork";
import { InvitationFinder } from "@/components/WeddingInvitations";
import AdminWeddingsSection from "@/components/AdminWeddingsSection";
import { SITE_NAME, canonicalUrl } from "@/lib/brand";
import { HOME_FAQ, WALLETS } from "@/lib/public-content";
import { OG_IMAGE, PUBLIC_ROBOTS, homeStructuredData } from "@/lib/seo";
import { ContactCards, DesignGrid } from "@/components/PublicPage";

/**
 * Public homepage (§11), server-rendered so crawlers and no-JS
 * visitors see the full public page. The hero is final copy in every
 * auth state — no sign-in card, no arch artwork, no client island in
 * the hero. The client islands are Weddings Coming Up and the
 * invitation finder; Weddings Coming Up renders/fetches nothing
 * before the server verifies admin, so no
 * wedding data is in this page, its HTML, or any request it makes
 * for a public viewer. Signed-in admin sees this exact marketing
 * page plus Weddings Coming Up — no cloaking.
 */
const DESCRIPTION =
  `${SITE_NAME} gives every meher guest a personal invitation with two scans: welcomed by name at the door, and paid their sooryo secure. No one leaves until paid.`;

export const metadata: Metadata = {
  title: {
    absolute: `${SITE_NAME} — Somali Meher Wedding Invitations | Door Check-In & Guest Sooryo`,
  },
  description: DESCRIPTION,
  alternates: { canonical: canonicalUrl("/") },
  robots: PUBLIC_ROBOTS,
  openGraph: {
    title: `${SITE_NAME} — Somali Meher Wedding Invitations | Door Check-In & Guest Sooryo`,
    description: DESCRIPTION,
    url: canonicalUrl("/"),
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Somali Meher Wedding Invitations`,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
};

const JOURNEY = [
  { icon: "link", title: "Receive your link", text: "Your personal invitation arrives as one private link — made for you alone, with your name on the photo." },
  { icon: "pen", title: "Fill in your details", text: "Add your name and phone once. Your name joins the invitation photo; your photo and number stay private." },
  { icon: "door", title: "Check in at the door", text: "Show scan 1 at the hall and be welcomed in by name — no lists, no confusion at the entrance." },
  { icon: "phone", title: "Submit payment details", text: "When we open it at the wedding, send your phone, holder name and EVC Plus, eDahab or Jeeb." },
  { icon: "clock", title: "Wait 5 minutes", text: "Request success — wait 5 minutes to get paid. The family holds the money safely until we pay you." },
  { icon: "wallet", title: "Paid", text: "Your sooryo arrives in full, paid by us. Payment secure — no one leaves until paid." },
];

/** Visible FAQ — structured data mirrors this word-for-word (§9.9/§10.5). */
const FAQ = HOME_FAQ;

export default function Home() {
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData(FAQ)) }}
      />

      {/* ================= HERO (§11.3: one centred column) ================= */}
      <section className="home-hero">
        <div className="wrap-wide">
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
            <p className="hero-more">
              <Link href="/somali-meher-invitations">Somali meher invitations in Mogadishu</Link>
            </p>
            <div className="trust-row">
              <span><Icon name="user" size={18} /> Your invitation, only for you</span>
              <span><Icon name="shield" size={18} /> Payment secure</span>
              <span><Icon name="heart" size={18} /> No one leaves until paid</span>
            </div>
            <div className="hero-divider" aria-hidden="true" />
            <p className="hero-wallet-label">Sooryo paid on</p>
            <div className="wallet-row hero-wallets" aria-label="Payment wallets">
              {WALLETS.map((w) => (
                <span className="wallet-chip" key={w.name}>
                  <i />
                  <b>{w.name}</b>
                  <span>{w.provider}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Admin only: Weddings Coming Up (renders/fetches nothing otherwise) */}
      <AdminWeddingsSection />

      {/* ================= DESIGNS SHOWCASE (§12: directly under hero / Weddings Coming Up) ================= */}
      <section className="section designs-showcase" id="designs">
        <div className="wrap-wide designs-showcase-wrap">
          <div className="center">
            <p className="eyebrow center-eyebrow">Invitation Designs</p>
            <h2 className="h2">Four designs, <em>colours on point</em></h2>
            <p className="lede">
              Maroon, Ivory Gold, Blush Rose or Midnight — see each design big and clear, in its
              true colours. Choose one, or bring your own design photo: we add each guest&apos;s
              name and the two scans over the bottom of the photo.
            </p>
          </div>

          <DesignGrid showcase />
          <p className="center section-more">
            <Link href="/meher-invitation-designs">See meher invitation designs</Link>
          </p>
        </div>
      </section>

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

      {/* ================= PAYMENT SECURE ================= */}
      <section className="section section-pale">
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

          <div className="home-stats">
            <div className="stat"><b>2</b><span>scans on every invitation</span></div>
            <div className="stat"><b>1</b><span>sooryo per guest</span></div>
            <div className="stat"><b>5 min</b><span>from request to paid</span></div>
          </div>
          <p className="center section-more">
            <Link href="/guest-sooryo-payment">How guest sooryo payment works</Link>
          </p>
        </div>
      </section>

      {/* ================= INVITATION FINDER ================= */}
      <section className="section finder-section">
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

      {/* ================= CONTACT / CLOSING CTA (one band, §11.4/§12.3) ================= */}
      <section className="section" id="contact">
        <div className="wrap-wide">
          <div className="cta-band">
            <p className="eyebrow">Contact</p>
            <h2>Talk to {SITE_NAME}</h2>
            <p>
              Your meher, your guests, one personal link each. Call or WhatsApp us on either
              number to order — every guest welcomed by name and paid their sooryo secure. No
              one leaves until paid.
            </p>
            <ContactCards />
            <div className="hero-actions cta-actions">
              <Link className="btn" href="/order">Order for your meher</Link>
              <a className="btn btn-ghost" href="#open-invitation">Open my invitation</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
