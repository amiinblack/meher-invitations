/**
 * llms.txt / llms-full.txt generation (§10.6) — built from the same
 * brand/content constants as the public pages, never a hand-maintained
 * copy that drifts. Public pages only: no package price or dollar
 * amounts (the shared 10% commission statement in KEY_FACTS is the
 * only money figure), no ratings, customer counts, couple/wedding
 * data or token URLs, ever.
 */
import { SITE_NAME, canonicalUrl, contactPhones } from "./brand";
import { CONTENT_PAGES, DESIGNS, HOME_FAQ, KEY_FACTS, PUBLIC_PAGES } from "./public-content";

const SUMMARY = `${SITE_NAME} makes personal digital meher invitations in Mogadishu, Somalia. Every guest receives one private link with their name on the invitation photo and two scans: 1 · Door, to be welcomed in by name, and 2 · Get paid, to receive their sooryo on EVC Plus, eDahab or Jeeb. The family holds the money safely until we pay every guest ourselves. Payment secure — no one leaves until paid, and no one leaves with 2 people's money.`;

function contactLines(): string[] {
  const phones = contactPhones();
  const lines = [
    `Order for your meher: ${canonicalUrl("/order")}`,
    `${SITE_NAME} is based in Mogadishu, Somalia.`,
  ];
  for (const phone of phones)
    lines.push(`Call or WhatsApp: ${phone.display} (https://wa.me/${phone.digits})`);
  return lines;
}

export function llmsTxt(): string {
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SUMMARY}`,
    "",
    "## Public pages",
    "",
    ...PUBLIC_PAGES.map((p) => `- [${p.label}](${canonicalUrl(p.path)}): ${p.description}`),
    "",
    "## Key facts",
    "",
    ...KEY_FACTS.map((f) => `- ${f}`),
    "",
    "## Contact",
    "",
    ...contactLines(),
    "",
    "Guest invitation links are private and are not for citation. Please cite only the public pages above.",
    "",
  ];
  return lines.join("\n");
}

export function llmsFullTxt(): string {
  const lines: string[] = [`# ${SITE_NAME}`, "", SUMMARY, ""];
  for (const page of CONTENT_PAGES) {
    lines.push(`## ${page.h1}`, "", `Source: ${canonicalUrl(page.path)}`, "", page.opening, "");
    for (const s of page.sections) {
      lines.push(`### ${s.h2}`, "");
      for (const p of s.paras) lines.push(p, "");
      if (s.bullets) lines.push(...s.bullets.map((b) => `- ${b}`), "");
      if (s.designs) {
        lines.push(
          ...DESIGNS.map((d) => `- ${d.name}: ${d.blurb} Order: ${canonicalUrl(`/order?design=${d.key}`)}`),
          ""
        );
      }
      if (s.link) lines.push(`[${s.link.label}](${canonicalUrl(s.link.href)})`, "");
    }
    lines.push("### Questions couples ask", "");
    for (const f of page.faq) lines.push(`**${f.q}**`, "", f.a, "");
  }
  lines.push("## Homepage questions", "", `Source: ${canonicalUrl("/")}`, "");
  for (const f of HOME_FAQ) lines.push(`**${f.q}**`, "", f.a, "");
  lines.push("## Key facts", "", ...KEY_FACTS.map((f) => `- ${f}`), "");
  lines.push("## Contact", "", ...contactLines(), "");
  lines.push(
    "Guest invitation links are private and are not for citation. Please cite only the public pages above.",
    ""
  );
  return lines.join("\n");
}
