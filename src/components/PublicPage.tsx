import Link from "next/link";
import { QrArt } from "./Artwork";
import { SITE_NAME, contactPhone } from "@/lib/brand";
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

export function DesignGrid() {
  return (
    <div className="design-grid">
      {DESIGNS.map((d) => (
        <article className="design-card" key={d.key}>
          <div className="design-arch">
            {/* Resized via the image optimizer for the card box (§10.9):
                384w/640w candidates instead of the full-size photo. */}
            <img
              loading="lazy"
              decoding="async"
              width={640}
              height={800}
              sizes="(max-width: 640px) 86vw, 320px"
              src={`/_next/image?url=${encodeURIComponent(d.photo)}&w=640&q=75`}
              srcSet={`/_next/image?url=${encodeURIComponent(d.photo)}&w=384&q=75 384w, /_next/image?url=${encodeURIComponent(d.photo)}&w=640&q=75 640w`}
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
 * Contact band (§10.7): order CTA always; call/WhatsApp buttons only
 * when the user has provided CONTACT_PHONE. Empty phone = no number,
 * no placeholder, no dead WhatsApp button — anywhere.
 */
export function ContactBand() {
  const phone = contactPhone();
  return (
    <section className="section public-contact" aria-label={`Talk to ${SITE_NAME}`}>
      <div className="wrap-wide">
        <div className="cta-band">
          <p className="eyebrow">Contact</p>
          <h2>Talk to {SITE_NAME}</h2>
          <p>
            Ordering for your meher? Tell us your names, hall and how many guests — we will
            contact you to arrange everything.
          </p>
          {phone && <p className="contact-phone">Call or WhatsApp: {phone.display}</p>}
          <div className="hero-actions contact-actions">
            <Link className="btn" href="/order">
              Order for your meher
            </Link>
            {phone && (
              <>
                <a className="btn btn-ghost" href={`tel:${phone.e164}`}>
                  Call {phone.display}
                </a>
                <a
                  className="btn btn-ghost"
                  href={`https://wa.me/${phone.digits}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp {SITE_NAME}
                </a>
              </>
            )}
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
