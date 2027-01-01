# Casuumad — Launch & Local SEO Steps

Canonical domain: **https://casuumad.com** (already live in code: metadata,
canonical, OG/Twitter, sitemap, robots, JSON-LD, llms.txt and every invite
link / WhatsApp text / QR scan / CSV link). Name/address/phone (NAP) must be
identical everywhere: **Casuumad · Mogadishu, Somalia · https://casuumad.com**
plus the one phone number below, once provided.

**Blocked until the user provides:** ☐ real contact phone number ·
☐ any public street address / opening hours (only if he wants them public) ·
☐ DNS/registrar access for casuumad.com · ☐ Google Business Profile
verification (done by him, under his Google account) · ☐ Search Console /
Bing accounts (his). Nothing below may be created with an invented address,
hours, phone, photo or review.

Owners: **[User]** = only the user can do it. **[Dev]** = developer/Muse.

---

## 1. Domain preflight + redirect flip (do this first)

Canonical URLs already point at casuumad.com. The old-host redirect is
**env-gated OFF** (`CANONICAL_HOST_REDIRECT`) so live access cannot break
before DNS is verified. Flip in this exact order:

- [ ] **[User]** Add `casuumad.com` to the Vercel project; set the DNS
      records exactly as Vercel instructs at the registrar (apex + `www`).
- [ ] **[Dev]** Verify apex + `www` resolve and HTTPS is issued with no
      browser warning (phone + desktop).
- [ ] **[Dev]** Visit `https://casuumad.com/` directly **before** flipping:
      public gate loads, `/order` loads, a test guest link opens guest
      chrome, `/robots.txt`, `/sitemap.xml`, `/llms.txt` answer 200.
- [ ] **[User/Dev]** Supabase Auth redirect allowlist contains return URLs
      for **both** origins during transition: `/`, `/admin`, `/door`,
      `/payments`, `/invitations` on casuumad.com **and** on the old host.
      (OAuth `redirectTo` stays on the current origin in code, so sign-in
      works on either host.) Test Google sign-in end-to-end on casuumad.com
      with the admin account. Note: browser sign-in is stored per origin —
      Admin signs in with Google **once** again on casuumad.com, then stays
      signed in there. The session does not "move".
- [ ] **[User]** Re-confirm the spelling **Casuumad** at flip time. If it
      changes, stop: domain, OG image, manifest and titles change together
      (one constant: `SITE_NAME` in `src/lib/brand.ts`).
- [ ] **[Dev]** Set production env (no values in chat/repo):
      `NEXT_PUBLIC_SITE_URL=https://casuumad.com`,
      `NEXT_PUBLIC_CONTACT_PHONE=` (only when the user provides the number),
      `GOOGLE_SITE_VERIFICATION=` / `BING_SITE_VERIFICATION=` (from §3/§4).
- [ ] **[Dev]** Flip trial: `CANONICAL_HOST_REDIRECT=307` + redeploy.
      Old-host requests redirect to the same path + query on casuumad.com
      (preview deployments and localhost never redirect). Trial ≥48 hours
      of real use: Admin sign-in, guest link, door scan, Get paid scan,
      WhatsApp share, an old shared link and an old printed QR.
- [ ] **[Dev]** Flip permanent: `CANONICAL_HOST_REDIRECT=308` + redeploy.
      308 is hard for browsers to un-cache — that is why it comes last.
      Rollback before this step: set the env back to `0` + redeploy.
      After 308, server rollback is still possible but returning browsers
      may keep the cached redirect. Record which state (off/307/308) is live.
- [ ] **[User/Dev]** `www.casuumad.com` → `https://casuumad.com` permanent
      redirect (Vercel domain settings; the middleware also redirects www
      while the flag is on). Apex is canonical; no link/QR ever uses www.
- [ ] **[Dev]** Never remove the old host from the Vercel project: old
      WhatsApp links and printed QRs must keep working through the redirect
      indefinitely. Tokens and guest rows are never edited to "fix" links.

## 2. Contact phone (one value, user-provided)

- [ ] **[User]** Provide the real number in E.164 format (e.g. `+252…`).
      Never paste API keys/passwords in chat; a public contact number is fine.
- [ ] **[Dev]** Set `NEXT_PUBLIC_CONTACT_PHONE` to that one value + redeploy.
      It then appears in the contact band (home, content pages, /order),
      footer, `tel:`/WhatsApp buttons, JSON-LD `contactPoint` and llms.txt.
      Until then the site shows **no number at all** — no placeholder.
- [ ] **[Dev]** Use the identical number/format on Google Business Profile
      and Bing Places (§5/§6). One number, everywhere, or none.

## 3. Google Search Console **[User owns, Dev guides]**

- [ ] After the flip (§1), add a **Domain property** for `casuumad.com`
      under the user's Google account; verify by DNS TXT at the registrar.
      (Alternative: URL-prefix property + `GOOGLE_SITE_VERIFICATION` env meta.)
- [ ] Submit `https://casuumad.com/sitemap.xml`.
- [ ] URL-Inspect all five public pages — indexable, canonical =
      casuumad.com self: `/`, `/order`, `/somali-meher-invitations`,
      `/meher-invitation-designs`, `/guest-sooryo-payment`.
- [ ] URL-Inspect one private route (e.g. `/admin`) — must be excluded.
      Never submit guest/admin URLs for indexing.
- [ ] If a verified old-host property exists, use **Change of Address**
      to casuumad.com.
- [ ] After 1–2 weeks: check Pages/Coverage for the three new pages;
      monitor queries for meher/sooryo terms; fix only real issues.

## 4. Bing Webmaster Tools + IndexNow **[User owns, Dev guides]**

- [ ] Import the site from Search Console (or verify by DNS TXT /
      `BING_SITE_VERIFICATION` env meta for the `msvalidate.01` tag).
- [ ] Submit the same sitemap; URL-inspect the five public pages.
- [ ] **[Dev]** Enable IndexNow: generate a key, serve the key file at the
      site root (public by design), and ping IndexNow on publish of the
      three content pages and on the domain flip. Bing also feeds several
      AI search experiences, so this is part of GEO, not an extra.

## 5. Google Business Profile **[User creates + verifies]**

- [ ] Create under the **user's** Google account — never the developer's.
- [ ] Business name: `Casuumad` (exact). Primary category: `Wedding service`.
      Add a secondary category only if truthful.
- [ ] Service-area business based in **Mogadishu**, address **hidden** unless
      the user provides a real public address. Service area: Mogadishu
      (wider only if true). If verification demands an address he does not
      want public, use the service-area/hidden-address options or pause GBP
      and record the decision here.
- [ ] Phone = the one `NEXT_PUBLIC_CONTACT_PHONE` value (§2). Website =
      `https://casuumad.com`. Hours only if the user states real hours.
- [ ] Description: use the opening answer from
      `/somali-meher-invitations` (personal digital meher invitations in
      Mogadishu, two scans, payment secure — no one leaves until paid).
- [ ] Photos: logo + generic design-style photos only (Maroon, Ivory Gold,
      Blush Rose, Midnight). **No couple/guest photos, no stock "office".**
- [ ] Complete verification as Google offers (video/phone/postcard) — user.
- [ ] Then: link GBP website to casuumad.com; add services (meher
      invitations, door check-in, guest sooryo payment) with benefit
      descriptions; seed Q&A with the site FAQ wording; request reviews
      **only from real customers after real weddings** — never buy, invent
      or incentivise reviews.

## 6. Bing Places **[User owns]**

- [ ] Import from Google Business Profile if offered; otherwise create with
      **identical NAP**: Casuumad · Mogadishu, Somalia · same phone ·
      https://casuumad.com, same description and design-style photos.
- [ ] Verify as Bing requires; keep hours/address rules identical to GBP.

## 7. Legitimate backlink / mention outreach (no bought links, ever)

Rules: no paid links, no link farms/PBNs, no fake reviews, no spam
comments, no doorway pages. Every target below is a real relationship or a
real profile the user controls. Track each in a sheet: target, contact,
date asked, reply, live URL.

**Profiles the user controls (do first, free, NAP-identical):**
- [ ] Google Business Profile (§5) and Bing Places (§6) website links.
- [ ] Apple Business Connect listing (same NAP, service-area if offered).
- [ ] Facebook Page, Instagram, TikTok, YouTube channel, LinkedIn company
      page — website field = https://casuumad.com, same name/description,
      design-style photos only. Pin a post explaining the two scans.
- [ ] WhatsApp Business profile (once the phone exists): website link,
      catalogue = the four design styles, away message pointing to /order.

**Wedding ecosystem partners in Mogadishu (ask, don't pay for links):**
- [ ] Meher/wedding halls and hotels Casuumad guests actually use: ask to
      be listed as a recommended invitation/payment partner on their
      website/Facebook page, and offer the same courtesy back only if true.
- [ ] Wedding photographers/videographers, decorators, makeup artists,
      dress/tailor shops, cake and catering businesses: partner mentions,
      "vendors we work with" pages, joint Instagram posts after real
      weddings (with the couple's permission, no guest data/photos).
- [ ] Invitation/print shops that don't offer digital invitations: referral
      arrangement for couples who ask for digital + sooryo payment.

**Directories and community (only where Casuumad genuinely qualifies):**
- [ ] Somali business directories and Mogadishu local listings that accept
      real service businesses (verify each is real and moderated first).
- [ ] Wedding vendor directories (e.g. WeddingWire, Zola, Hitched) **only
      if** they accept Somalia-based vendors — check eligibility, never
      fake a location to get listed.
- [ ] Somali diaspora community sites/newsletters and wedding-planning
      groups: contribute a genuinely useful guide (e.g. "how sooryo payment
      works at a meher") linking to `/guest-sooryo-payment`, with moderator
      permission. No drive-by link drops.
- [ ] Local media / blogs covering Somali weddings or startups: pitch the
      real story (door check-in + secure sooryo in Mogadishu) once there is
      a real wedding to point to, with the couple's permission.

**Content that earns links:**
- [ ] Keep the three content pages accurate and current; they are the
      linkable assets (`/somali-meher-invitations`,
      `/meher-invitation-designs`, `/guest-sooryo-payment`).
- [ ] Short real videos (with permission) of door check-in and a guest
      getting paid, posted on the profiles above, linking to the matching
      page. Never show a guest's phone, token, QR scan or amount.

**Outreach message skeleton (adapt, keep honest):**
> Salaam, I'm [name] from Casuumad (casuumad.com). We make personal digital
> meher invitations in Mogadishu — guests are welcomed by name at the door
> and paid their sooryo secure on EVC Plus, eDahab or Jeeb. If your couples
> ask about invitations or guest payment, we'd be glad to be listed as a
> partner. Happy to show you how it works at your hall.

## 8. Post-launch checks

- [ ] **1 week:** Search Console + Bing indexing of the five pages,
      GBP/Bing Places live and accurate, old links/QRs still landing,
      redirect state recorded (off/307/308).
- [ ] **1 month:** queries/impressions for meher + sooryo terms, GBP
      insights (calls/directions/website taps), real reviews only,
      AI-answer spot checks: ask ChatGPT/Perplexity/Google AI the site FAQ
      questions ("Where can I get a Somali meher invitation in Mogadishu?",
      "Can guests receive sooryo on EVC Plus?") and note whether Casuumad
      is cited accurately. Fix facts at the source (site copy/llms.txt),
      never by stuffing keywords.
- [ ] Ongoing: bump `CONTENT_UPDATED` in `src/lib/public-content.ts` only
      when public copy actually changes; keep NAP identical everywhere;
      if the phone/address/hours ever change, change the one env value and
      every listing in the same week.
