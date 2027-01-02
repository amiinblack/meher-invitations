/**
 * Public marketing copy — ONE source for the homepage sections, the
 * three §10.3 content pages, FAQ structured data and llms.txt /
 * llms-full.txt, so visible text, schema and AI-readable files can
 * never drift apart (§10.5/§10.6). Honesty rules (§9.0/§10.3): no
 * package price and no dollar amounts — the only money figure is
 * the user's 10% commission rule (PRICE_STATEMENT below, stated
 * plainly everywhere price is mentioned) — no
 * ratings/reviews/customer counts, no
 * couple names/dates/venues, no "sample", no "payment locked", no
 * instant/automatic payment claim. Benefit lines are exact:
 * "Payment secure." · "No one leaves until paid." · "No one leaves
 * with 2 people's money." · the family holds the money safely until
 * we pay the guests ourselves.
 */
import { SITE_NAME } from "./brand";

/** Honest content-change date for sitemap lastModified (§10.8) — bump
 *  only when public copy actually changes, never per deploy. */
export const CONTENT_UPDATED = "2027-01-02";

/**
 * The price rule, in the user's own terms — ONE shared statement so
 * the visible pages, FAQ structured data and llms.txt / llms-full.txt
 * always say exactly the same thing: no package price, commission is
 * 10% of the total guest money, added on top. Never paraphrase this
 * elsewhere and never add a dollar package amount.
 */
export const PRICE_STATEMENT =
  "There is no package price. You choose the sooryo amount per guest and how many people. We add 10% on top of that total — that 10% is our commission. The order form shows the exact total before you submit, and every guest receives their full amount.";

export const DESIGNS = [
  { key: "maroon", photo: "/designs/design-maroon.webp", name: "Maroon", blurb: "Deep maroon and gold — the classic meher look.", chips: ["#641220"] },
  { key: "ivory-gold", photo: "/designs/design-ivory-gold.webp", name: "Ivory Gold", blurb: "Soft ivory with gold, light and elegant.", chips: ["#F7F0DC", "#C9A227"] },
  { key: "blush-rose", photo: "/designs/design-blush-rose.webp", name: "Blush Rose", blurb: "Blush pink roses for a gentle, romantic invitation.", chips: ["#E3A6B0"] },
  { key: "midnight", photo: "/designs/design-midnight.webp", name: "Midnight", blurb: "Midnight blue and gold, calm and premium.", chips: ["#101E3C"] },
] as const;

export const WALLETS = [
  { name: "EVC Plus", provider: "Hormuud" },
  { name: "eDahab", provider: "Somtel" },
  { name: "Jeeb", provider: "Somnet" },
] as const;

export interface FaqItem {
  q: string;
  a: string;
}

/** AEO direct-answer FAQ (§10.5). A question repeated across pages
 *  reuses the identical object, so wording can never diverge. */
export const FAQ = {
  guestInvitation: {
    q: "How does a guest get their invitation?",
    a: "Each guest receives one personal link with their name on the invitation photo. That link opens only their wedding — their door pass and their sooryo, safe in their hands.",
  },
  howPaid: {
    q: "How are guests paid their sooryo?",
    a: "Payment secure. The family holds the money safely until we pay every guest ourselves on EVC Plus, eDahab or Jeeb. No one leaves until paid, and no one leaves with 2 people's money.",
  },
  signIn: {
    q: "Do guests need to sign in?",
    a: "No. Guests open their personal link — no account, no password.",
  },
  order: {
    q: `How do we order ${SITE_NAME} for our meher?`,
    a: "Tap Order for your meher, choose a design or bring your own design photo, and tell us your names, hall and how many guests. We will contact you to arrange everything.",
  },
  where: {
    q: "Where can I get a Somali meher invitation in Mogadishu?",
    a: `${SITE_NAME} makes personal digital meher invitations in Mogadishu, Somalia. Order on casuumad.com, choose a design or bring your own photo, and every guest receives their own link with two scans: Door and Get paid.`,
  },
  cost: {
    q: `How much does a ${SITE_NAME} meher invitation cost?`,
    a: PRICE_STATEMENT,
  },
  howPaidMeher: {
    q: "How are meher guests paid their sooryo?",
    a: "Payment secure. The family holds the money safely until we pay every guest ourselves on EVC Plus, eDahab or Jeeb. No one leaves until paid, and no one leaves with 2 people's money.",
  },
  evc: {
    q: "Can guests receive sooryo on EVC Plus?",
    a: "Yes. Guests choose EVC Plus, eDahab or Jeeb and submit their phone and holder name from their personal invitation. The family holds the money safely until we pay every guest ourselves — no one leaves until paid.",
  },
  door: {
    q: "How does door check-in work at a meher?",
    a: "Each guest's invitation carries scan 1 · Door. It is checked at the hall door and the guest is welcomed in by name — no paper lists, and the invitation opens only that guest's wedding.",
  },
  account: {
    q: "Do guests need an account or password?",
    a: "No. Guests open the personal link we sent them — no account, no password.",
  },
  ownDesign: {
    q: "Can I use my own meher invitation design photo?",
    a: "Yes. Bring your own design photo on the order form, or choose Maroon, Ivory Gold, Blush Rose or Midnight. We add each guest's name and the two scans, Door and Get paid, over the bottom of the photo.",
  },
  lostLink: {
    q: "What if a guest loses their invitation link?",
    a: "Ask the couple to resend that guest's personal link. The same link holds their door pass and their sooryo, safe in their hands.",
  },
  outside: {
    q: `Is ${SITE_NAME} available outside Mogadishu?`,
    a: `${SITE_NAME} is based in Mogadishu, Somalia. Tell us your hall and guest count on the order form and we will contact you to arrange everything.`,
  },
} satisfies Record<string, FaqItem>;

/** Homepage FAQ — the §9.4 questions plus the cost question, so the
 *  price rule is stated plainly on the homepage itself. */
export const HOME_FAQ: FaqItem[] = [FAQ.guestInvitation, FAQ.howPaid, FAQ.cost, FAQ.signIn, FAQ.order];

export interface PublicSection {
  h2: string;
  /** Paragraphs of plain copy. */
  paras: string[];
  bullets?: string[];
  /** Descriptive in-content link rendered after the copy. */
  link?: { href: string; label: string };
  /** Render the four design style cards inside this section. */
  designs?: boolean;
  /** Render the wallet chips inside this section. */
  wallets?: boolean;
  /** Render the two-scan illustration cards inside this section. */
  scans?: boolean;
}

export interface PublicPageContent {
  path: string;
  /** Short name for breadcrumbs / llms.txt. */
  label: string;
  /** Title without the " — Casuumad" template suffix (§10.8). */
  title: string;
  description: string;
  h1: string;
  /** Direct-answer opening paragraph (§10.3/§10.5 AEO pattern). */
  opening: string;
  sections: PublicSection[];
  faq: FaqItem[];
}

export const PAGE_SOMALI: PublicPageContent = {
  path: "/somali-meher-invitations",
  label: "Somali meher invitations",
  title: "Somali Meher Invitations in Mogadishu",
  description:
    "Personal Somali meher invitations in Mogadishu: every guest welcomed by name at the door and paid their sooryo secure. No one leaves until paid. Order for your meher.",
  h1: "Somali Meher Invitations in Mogadishu",
  opening: `${SITE_NAME} makes personal digital meher invitations in Mogadishu, Somalia. Every guest receives one private link with their name on the invitation photo and two scans: 1 · Door, to be welcomed in by name, and 2 · Get paid, to receive their sooryo. Payment secure — no one leaves until paid.`,
  sections: [
    {
      h2: "One invitation, two scans",
      paras: [
        "A paper invitation tells a guest where to come. A Casuumad invitation also welcomes them when they arrive and looks after their sooryo before they leave. Scan 1 · Door is checked at the hall door, so each guest is welcomed in by name and the entrance stays calm. Scan 2 · Get paid is where the guest submits their payment details when we open it at the wedding, so their sooryo reaches the right person.",
        "Both scans live on the same personal invitation photo, under the guest's own name. There is nothing extra to carry, nothing to print for every guest, and no list to search through at the door while people are waiting.",
      ],
      scans: true,
    },
    {
      h2: "How ordering works",
      paras: [
        `Ordering is simple. Choose one of our designs or bring your own design photo, then tell us your names, your hall, your date and how many guests you are inviting. ${PRICE_STATEMENT}`,
        "After you send the order, we contact you to arrange everything. Each guest then receives their own personal link — one guest, one invitation, made for them alone. If a guest loses their link, the same personal link can simply be resent.",
      ],
      link: { href: "/order", label: "Order for your meher" },
    },
    {
      h2: "Welcomed by name at the door",
      paras: [
        "On the day, every guest shows scan 1 · Door from their own invitation. The scan is checked at the hall door and the guest is welcomed in by name — no paper lists, no confusion at the entrance, and no searching for a name while the queue grows behind them.",
        "Because each invitation is personal, it opens only that guest's wedding. Their place is saved before they arrive, and the family can see the door stay calm and organised from the first guest to the last.",
      ],
      link: { href: "/meher-invitation-designs", label: "See meher invitation designs" },
    },
    {
      h2: "Sooryo paid secure",
      paras: [
        "The sooryo is where families worry most, so we made it the heart of Casuumad. The family holds the money safely until we pay every guest ourselves on EVC Plus, eDahab or Jeeb. Payment secure — no one leaves until paid, and no one leaves with 2 people's money.",
        "Each guest submits their phone, holder name and wallet from their own invitation when we open Get paid at the wedding, then waits 5 minutes to get paid in full. One sooryo per guest, fair for everyone, and nobody is forgotten at the end of a long day.",
      ],
      link: { href: "/guest-sooryo-payment", label: "How guest sooryo payment works" },
    },
    {
      h2: "Designs for your meher",
      paras: [
        "Choose Maroon, Ivory Gold, Blush Rose or Midnight, or bring your own design photo and we will add each guest's name and the two scans over the bottom of the photo. Every design carries the same welcome and the same payment-secure promise — only the look changes.",
      ],
      link: { href: "/meher-invitation-designs", label: "Meher invitation designs" },
    },
  ],
  faq: [FAQ.where, FAQ.cost, FAQ.howPaidMeher, FAQ.door, FAQ.outside, FAQ.order],
};

export const PAGE_DESIGNS: PublicPageContent = {
  path: "/meher-invitation-designs",
  label: "Meher invitation designs",
  title: "Meher Invitation Designs",
  description:
    "Maroon, Ivory Gold, Blush Rose and Midnight meher invitation designs — or bring your own photo. Each guest's name and two scans, Door and Get paid, on every invitation.",
  h1: "Meher Invitation Designs",
  opening: `Choose a ${SITE_NAME} meher invitation design — Maroon, Ivory Gold, Blush Rose or Midnight — or bring your own design photo. We add each guest's name and the two scans, Door and Get paid, over the bottom of the photo, so every invitation is personal to one guest.`,
  sections: [
    {
      h2: "Four designs, ready for your meher",
      paras: [
        "Each design is a full invitation photo with room for your names and your day, finished with each guest's name and the two scans over the bottom of the photo. Pick the look that feels like your meher, then order that design and tell us your names, hall and guest count.",
      ],
      designs: true,
    },
    {
      h2: "Bring your own design photo",
      paras: [
        "Already have a design you love? Bring your own design photo on the order form. We keep your artwork as it is and add each guest's name and the two scans, Door and Get paid, over the bottom of the photo, so your design gains the welcome and the payment-secure promise without losing its look.",
        "This is the right choice when a designer has already made your invitation, when your family has a style in mind, or when you want the invitation to match your hall, your colours or your outfits on the day.",
      ],
      link: { href: "/order", label: "Order with your own design photo" },
    },
    {
      h2: "Your guest's name on every invitation",
      paras: [
        "Every invitation is made for one guest. Their name joins the invitation photo, so the link they receive feels personal from the first moment they open it — this invitation is for them, and it opens only their wedding.",
        "Privacy is kept simple and safe: the guest's name is on the photo, but their photo and phone number never are. Those details stay private, used only for their welcome at the door and their sooryo payment.",
      ],
    },
    {
      h2: "Two scans on every design",
      paras: [
        "Whichever design you choose, the bottom of the photo carries the same two scans. Scan 1 · Door welcomes the guest in by name at the hall. Scan 2 · Get paid is where they submit their phone, holder name and wallet when we open it at the wedding. Payment secure — no one leaves until paid, and no one leaves with 2 people's money.",
        "The scans shown in our artwork are illustration only. Real scans are personal: each guest's own invitation carries their own two scans, safe in their hands.",
      ],
      scans: true,
      link: { href: "/somali-meher-invitations", label: "Somali meher invitations in Mogadishu" },
    },
  ],
  faq: [FAQ.ownDesign, FAQ.account, FAQ.lostLink, FAQ.cost, FAQ.order],
};

export const PAGE_SOORYO: PublicPageContent = {
  path: "/guest-sooryo-payment",
  label: "Guest sooryo payment",
  title: "Guest Sooryo Payment",
  description:
    "Meher guests receive sooryo on EVC Plus, eDahab or Jeeb. The family holds the money safely until we pay every guest ourselves. No one leaves until paid.",
  h1: "Guest Sooryo Payment, Secure",
  opening: `With ${SITE_NAME}, meher guests receive their sooryo on EVC Plus, eDahab or Jeeb. The family holds the money safely until we pay every guest ourselves. Payment secure — no one leaves until paid, and no one leaves with 2 people's money.`,
  sections: [
    {
      h2: "How a guest gets paid",
      paras: [
        "The guest opens their personal invitation link — no account, no password. When we open Get paid at the wedding, the guest submits their phone number, the holder name and their wallet: EVC Plus, eDahab or Jeeb. Then the invitation tells them plainly: wait 5 minutes to get paid.",
        "We pay every guest ourselves, in full, to the details they submitted. Their details are entered once and then kept safe, so nothing can be changed by someone else afterwards. The family holds the money safely until we pay them — that is what makes the payment secure.",
      ],
    },
    {
      h2: "EVC Plus, eDahab or Jeeb — guest's choice",
      paras: [
        "Guests choose the wallet they already use. One guest may want EVC Plus, another eDahab, another Jeeb — each person picks their own when they submit their payment details, and their sooryo is paid to that wallet.",
      ],
      wallets: true,
    },
    {
      h2: "One sooryo per guest",
      paras: [
        "Every invitation is personal to one guest, and it opens only that guest's wedding. That keeps the sooryo fair: one sooryo per guest, paid in full, and no one leaves with 2 people's money. Nobody is paid twice, and nobody is forgotten.",
        "For the family, this removes the hardest part of the day. There is no cash to guard, no crowd around one person with envelopes, and no guest leaving unsure whether their sooryo will reach them.",
      ],
    },
    {
      h2: "Welcomed by name first",
      paras: [
        "Payment comes after the welcome. Scan 1 · Door is checked at the hall door and the guest is welcomed in by name before Get paid is opened. The same personal invitation carries both moments: the welcome at the door and the sooryo before they leave.",
      ],
      link: { href: "/somali-meher-invitations", label: "Somali meher invitations in Mogadishu" },
    },
    {
      h2: "What guests need",
      paras: [
        "A guest needs only their personal link and a phone. There is no account to create and no password to remember. They open the link we sent them, fill in their details once, show scan 1 · Door at the hall, and submit their payment details when we open Get paid.",
        "If a guest loses their link, ask the couple to resend that guest's personal link. The same link holds their door pass and their sooryo, safe in their hands.",
      ],
      link: { href: "/meher-invitation-designs", label: "See meher invitation designs" },
    },
  ],
  faq: [FAQ.howPaidMeher, FAQ.evc, FAQ.door, FAQ.account, FAQ.lostLink],
};

/** The three §10.3 pages, in sitemap/nav order. */
export const CONTENT_PAGES: PublicPageContent[] = [PAGE_SOMALI, PAGE_DESIGNS, PAGE_SOORYO];

/** The five indexable public URLs (§10.8) with llms.txt descriptions. */
export const PUBLIC_PAGES = [
  {
    path: "/",
    label: `${SITE_NAME} — Somali Meher Wedding Invitations`,
    description:
      "Personal meher invitations with two scans: welcomed by name at the door, paid sooryo secure. No one leaves until paid.",
  },
  {
    path: "/order",
    label: "Order a Meher Invitation",
    description:
      "Order Casuumad for your meher: choose a design or bring your own photo, tell us your names, hall and guest count.",
  },
  ...CONTENT_PAGES.map((p) => ({ path: p.path, label: p.title, description: p.description })),
];

/** Key facts for llms.txt (§10.6) — same honesty rules as the pages. */
export const KEY_FACTS = [
  "Based in Mogadishu, Somalia. English-language service.",
  "Every guest receives one personal invitation link with their name on the invitation photo.",
  "Two scans over the bottom of every invitation photo: 1 · Door for check-in by name at the hall, 2 · Get paid for the guest sooryo.",
  "Guests receive sooryo on EVC Plus, eDahab or Jeeb — the guest chooses their wallet.",
  "The family holds the money safely until Casuumad pays every guest ourselves. Payment secure — no one leaves until paid, and no one leaves with 2 people's money.",
  "One sooryo per guest. Guests submit phone, holder name and wallet, then wait 5 minutes to get paid.",
  PRICE_STATEMENT,
  "Guests need no account and no password; they open their personal link.",
  "Couples order at casuumad.com/order, choose Maroon, Ivory Gold, Blush Rose or Midnight, or bring their own design photo.",
];
