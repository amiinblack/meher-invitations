/**
 * SEO/AEO helpers (§10.7/§10.8): per-page metadata and honest
 * structured data for the five public pages. Everything is built on
 * the canonical origin (casuumad.com). Forbidden here and everywhere:
 * aggregateRating, reviews, prices/offers, opening hours, geo
 * coordinates, street address, sameAs profiles — none have been
 * provided, so none are claimed. Every page graph carries the full
 * Organization + WebSite nodes (with both contact numbers), so no
 * @id reference dangles and the numbers are in JSON-LD site-wide.
 */
import type { Metadata } from "next";
import { SITE_NAME, SITE_TAGLINE, canonicalUrl, contactPhones } from "./brand";
import { DESIGNS, type FaqItem, type PublicPageContent } from "./public-content";

export const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
};

export const PUBLIC_ROBOTS: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: { index: true, follow: true, "max-image-preview": "large" },
};

/** Metadata for a §10.3 content page (title via "%s — Casuumad" template). */
export function publicPageMetadata(page: PublicPageContent): Metadata {
  const fullTitle = `${page.title} — ${SITE_NAME}`;
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: canonicalUrl(page.path) },
    robots: PUBLIC_ROBOTS,
    openGraph: {
      title: fullTitle,
      description: page.description,
      url: canonicalUrl(page.path),
      siteName: SITE_NAME,
      type: "website",
      locale: "en_US",
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: page.description,
      images: [OG_IMAGE],
    },
  };
}

const ORG_ID = `${canonicalUrl("/")}#organization`;

function organization() {
  const phones = contactPhones();
  return {
    // One entity, three true types: Organization + LocalBusiness
    // (ProfessionalService subtype) with only provided fields — city-
    // level address, no street/geo/hours; phones are the two
    // user-confirmed numbers from brand.ts.
    "@type": ["Organization", "LocalBusiness", "ProfessionalService"],
    "@id": ORG_ID,
    name: SITE_NAME,
    url: canonicalUrl("/"),
    logo: canonicalUrl("/icon-512.png"),
    image: canonicalUrl("/og.png"),
    description: "Personal digital meher invitations in Mogadishu, Somalia. Payment secure — no one leaves until paid.",
    areaServed: [
      { "@type": "City", name: "Mogadishu" },
      { "@type": "Country", name: "Somalia" },
    ],
    address: {
      "@type": "PostalAddress",
      addressLocality: "Mogadishu",
      addressCountry: "SO",
    },
    ...(phones.length
      ? {
          // telephone is a single text value (the primary number);
          // every number is listed in contactPoint below.
          telephone: phones[0].e164,
          contactPoint: phones.map((phone) => ({
            "@type": "ContactPoint",
            telephone: phone.e164,
            contactType: "customer service",
            areaServed: "SO",
            availableLanguage: "English",
          })),
        }
      : {}),
  };
}

function service(path: string, name: string, description: string) {
  return {
    "@type": "Service",
    "@id": `${canonicalUrl(path)}#service`,
    name,
    serviceType: "Somali meher wedding invitation with door check-in and guest sooryo payment",
    description,
    provider: { "@id": ORG_ID },
    areaServed: [
      { "@type": "City", name: "Mogadishu" },
      { "@type": "Country", name: "Somalia" },
    ],
    url: canonicalUrl(path),
  };
}

function faqPage(path: string, faq: FaqItem[]) {
  return {
    "@type": "FAQPage",
    "@id": `${canonicalUrl(path)}#faq`,
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

function breadcrumb(path: string, label: string) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${canonicalUrl(path)}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: canonicalUrl("/") },
      { "@type": "ListItem", position: 2, name: label, item: canonicalUrl(path) },
    ],
  };
}

function webPage(path: string, title: string, description: string) {
  return {
    "@type": "WebPage",
    "@id": `${canonicalUrl(path)}#webpage`,
    url: canonicalUrl(path),
    name: `${title} — ${SITE_NAME}`,
    description,
    inLanguage: "en",
    isPartOf: { "@id": `${canonicalUrl("/")}#website` },
    about: { "@id": ORG_ID },
  };
}

function website() {
  return {
    "@type": "WebSite",
    "@id": `${canonicalUrl("/")}#website`,
    name: SITE_NAME,
    url: canonicalUrl("/"),
    inLanguage: "en",
    publisher: { "@id": ORG_ID },
  };
}

/** Homepage @graph: Organization/LocalBusiness + WebSite + Service + FAQPage. */
export function homeStructuredData(faq: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization(),
      website(),
      service(
        "/order",
        `${SITE_NAME} meher wedding invitations`,
        "Every guest welcomed by name at the door and paid their sooryo secure. The family holds the money safely until we pay every guest ourselves."
      ),
      faqPage("/", faq),
    ],
  };
}

/** §10.3 page @graph per the §10.8 table. */
export function contentPageStructuredData(page: PublicPageContent) {
  const graph: object[] = [
    organization(),
    website(),
    webPage(page.path, page.title, page.description),
    breadcrumb(page.path, page.label),
  ];
  if (page.path === "/meher-invitation-designs") {
    graph.push({
      "@type": "ItemList",
      "@id": `${canonicalUrl(page.path)}#designs`,
      name: "Meher invitation designs",
      itemListElement: DESIGNS.map((d, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: `${d.name} meher invitation design`,
        url: canonicalUrl(`/order?design=${d.key}`),
      })),
    });
  } else {
    graph.push(service(page.path, `${page.title} — ${SITE_NAME}`, page.description));
  }
  graph.push(faqPage(page.path, page.faq));
  return { "@context": "https://schema.org", "@graph": graph };
}

/** /order @graph: Organization + WebSite + WebPage + BreadcrumbList, no offer/price (§10.8). */
export function orderStructuredData(description: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization(),
      website(),
      webPage("/order", "Order a Meher Invitation", description),
      breadcrumb("/order", "Order a Meher Invitation"),
    ],
  };
}
