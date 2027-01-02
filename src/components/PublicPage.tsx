import Link from "next/link";
import { QrArt } from "./Artwork";
import { SITE_NAME, contactPhones } from "@/lib/brand";
import { DESIGNS, WALLETS, type FaqItem, type PublicPageContent } from "@/lib/public-content";
import { contentPageStructuredData } from "@/lib/seo";

/**
 * Shared public-marketing building blocks (§10.3/§10.4/§10.7).
 * Server-rendered, identical copy for public/crawler/admin (chrome
 * differs, copy never does — no cloaking), and no wedding, guest or
 * order data is fetched or rendered by any of these components.
 */

export function Breadcrumb({ label }: { label: string }) {
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <ol>
        <li>
          <Link href="/">Home</Link>
        </li>
        <li aria-hidden="true">›</li>
        <li aria-current="page">{label}</li>
      </ol>
    </nav>
  );
}

export function DesignGrid({ showcase = false }: { showcase?: boolean }) {
  return (
    <div className={`design-grid${showcase ? " design-grid-showcase" : ""}`}>
      {DESIGNS.map((d) => (
        <article className="design-card" key={d.key}>
          {/* §12: full clean design photo, never cropped/filtered;
              q=90 with 384w/640w/800w candidates for colour truth. */}
          <Link
            className="design-photo-link"
            href={`/order?design=${d.key}`}
            aria-label={`Order the ${d.name} design`}
          >
            <img
              loading="lazy"
              decoding="async"
              width={800}
              height={1422}
              sizes="(max-width: 639px) calc(100vw - 68px), (max-width: 1079px) calc(50vw - 44px), 280px"
              src={`/_next/image?url=${encodeURIComponent(d.photo)}&w=640&q=90`}
              srcSet={`/_next/image?url=${encodeURIComponent(d.photo)}&w=384&q=90 384w, /_next/image?url=${encodeURIComponent(d.photo)}&w=640&q=90 640w, /_next/image?url=${encodeURIComponent(d.photo)}&w=800&q=90 800w`}
              alt={`${d.name} meher invitation design`}
            />
          </Link>
          <h3>
            <span
              className="design-chip"
              aria-hidden="true"
              style={{
                background:
                  d.chips.length > 1
                    ? `linear-gradient(90deg, ${d.chips[0]} 50%, ${d.chips[1]} 50%)`
                    : d.chips[0],
              }}
            />
            {d.name}
          </h3>
          <p>{d.blurb}</p>
          <Link className="btn btn-ghost design-order-btn" href={`/order?design=${d.key}`}>
            Order this design
          </Link>
        </article>
      ))}
    </div>
  );
}

export function WalletChips() {
  return (
    <div className="wallet-row wallet-row-inline" aria-label="Payment wallets">
      {WALLETS.map((w) => (
        <span className="wallet-chip" key={w.name}>
          <i />
          <b>{w.name}</b>
          <span>{w.provider}</span>
        </span>
      ))}
    </div>
  );
}

export function ScanIllustration() {
  return (
    <div className="qr-cards public-scan-cards">
      <div className="qr-card">
        <QrArt className="qr-art" />
        <b>1 · Door</b>
        <small>Entry check-in · illustration</small>
      </div>
      <div className="qr-card">
        <QrArt className="qr-art" />
        <b>2 · Get paid</b>
        <small>Payment secure · illustration</small>
      </div>
    </div>
  );
}

export function FaqSection({ faq, heading = "Questions couples ask" }: { faq: FaqItem[]; heading?: string }) {
  return (
    <section className="section section-pale public-faq" aria-label={heading}>
      <div className="wrap-wide">
        <div className="center">
          <p className="eyebrow center-eyebrow">Questions</p>
          <h2 className="h2">{heading}</h2>
        </div>
        <div className="faq-list">
          {faq.map((f) => (
            <details className="faq-item" key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Visible contact cards: every published number big and clear, each
 * with tap-to-WhatsApp and tap-to-call (user-confirmed numbers live
 * in brand.ts CONTACT_PHONES).
 */
export function ContactCards() {
  const phones = contactPhones();
  if (!phones.length) return null;
  return (
    <div className="contact-cards">
      {phones.map((phone) => (
        <div className="contact-card" key={phone.e164}>
          <p className="contact-card-label">Call or WhatsApp</p>
          <a className="contact-number" href={`tel:${phone.e164}`}>
            {phone.display}
          </a>
          <div className="contact-card-actions">
            <a
              className="btn contact-whatsapp-btn"
              href={`https://wa.me/${phone.digits}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp ${SITE_NAME} on ${phone.display}`}
            >
              WhatsApp
            </a>
            <a
              className="btn btn-ghost contact-call-btn"
              href={`tel:${phone.e164}`}
              aria-label={`Call ${SITE_NAME} on ${phone.display}`}
            >
              Call
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Contact section (§10.7): clear visible numbers with WhatsApp/call
 * actions, plus the order CTA. Used on /order and the content pages.
 */
export function ContactBand() {
  return (
    <section className="section public-contact" id="contact" aria-label={`Contact ${SITE_NAME}`}>
      <div className="wrap-wide">
        <div className="cta-band">
          <p className="eyebrow">Contact</p>
          <h2>Talk to {SITE_NAME}</h2>
          <p>
            Ordering for your meher? Call or WhatsApp us on either number — tell us your names,
            hall and how many guests, and we will arrange everything.
          </p>
          <ContactCards />
          <div className="hero-actions contact-actions">
            <Link className="btn" href="/order">
              Order for your meher
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Renders one §10.3 content page from the shared copy source. */
export function PublicContentPage({ page }: { page: PublicPageContent }) {
  return (
    <main className="public-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contentPageStructuredData(page)) }}
      />
      <section className="public-hero">
        <div className="wrap-wide">
          <Breadcrumb label={page.label} />
          <p className="eyebrow">
            {SITE_NAME} · Mogadishu, Somalia
          </p>
          <h1 className="public-h1">{page.h1}</h1>
          <p className="public-opening">{page.opening}</p>
          <div className="hero-actions">
            <Link className="btn" href="/order">
              Order for your meher
            </Link>
          </div>
        </div>
      </section>

      {page.sections.map((s, i) => (
        <section
          className={`section public-section${i % 2 === 1 ? " section-pale" : ""}`}
          key={s.h2}
        >
          <div className="wrap-wide public-copy">
            <h2 className="h2">{s.h2}</h2>
            {s.paras.map((p) => (
              <p key={p.slice(0, 48)}>{p}</p>
            ))}
            {s.bullets && (
              <ul className="check-list public-bullets">
                {s.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
            {s.designs && <DesignGrid />}
            {s.wallets && <WalletChips />}
            {s.scans && <ScanIllustration />}
            {s.link && (
              <p className="public-section-link">
                <Link href={s.link.href}>{s.link.label}</Link>
              </p>
            )}
          </div>
        </section>
      ))}

      <FaqSection faq={page.faq} />
      <ContactBand />
    </main>
  );
}
