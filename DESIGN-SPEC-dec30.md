# Meher site — Design Spec, 30 Dec 2026 (Agency 2: Designer)

For: Agency 1 (developer) to build to, Agency 3 (checker) to test against.
Site: Next.js in `~/workspace/meher-nextjs`, live https://meher-invitations.vercel.app
User orders behind this spec (voice, 30 Dec 2026): Door = separate page · Invitation page = only invitations, nothing else · Admin must SEE the list of guest invitations made, each link with its own photo and its own private two scans (not only a CSV download) · separate admin Payments page with the 5-minute rule and late requests visible.

## 0. Global rules (every page)

- **Look:** white background, deep emerald brand (`--green #0b6b3a`, `--green-deep #07331d`, pale `#e6f4ec`, gold `#c9a227` hairlines only). Serif display headings (Cormorant), sans body. Reuse existing classes: `.topnav`, `.page-head`, `.eyebrow`, `.card`, `.btn` (emerald filled), `.btn-ghost`, `.btn-small`, `.badge`, `.muted`, `.wrap` / `.wrap-wide`, `.grid2`, `.stats-row`/`.stat`, `.modal-overlay`/`.modal-card`.
- **English only.** No Somali words in UI. The word **"sample" never appears on site.**
- **Top nav, always visible incl. mobile, one row, this order:** Brand (Meher & Wedding / Invitation · Sooryo, links home `/`) · **Invitation** `/invitations` · **Order** `/order` · **Door** `/door` · **Payments** `/payments` (admin styling) · **Make invitations** `/admin#make-invitations` (admin styling) · **Admin** `/admin` (admin styling). Active page underlined/filled emerald. Nav must not overflow or wrap into two rows on a 360px phone; shrink type before wrapping.
- **Copy = benefits, never technical.** Banned to visitors/guests: "payment locked", "token", "backend", "database", "QR code system". Use exactly: **"Payment secure." · "No one leaves until paid." · "No one leaves with 2 people's money." · "The family holds the money safely until we pay the guests ourselves."** Admin-only screens may use working words (lock/unlock, code, CSV).
- **Privacy:** guest name is in the invitation photo/strip/download. Guest's own photo and phone NEVER in the invitation photo, strip, download, or door result. Private guest links/scans appear ONLY in Admin (signed in), never on public pages.
- **Multi-wedding:** every wedding separate — own guests, door, money. A guest from wedding A is rejected at wedding B's door and never paid from B's money. The four permanent weddings (Nafisa & Sultan/Safaari Grand, Hodan & Ahmed/Jazeera Palace, Fadumo & Yusuf/Decale, Amina & Khalid/SYL) always appear beside real Admin-added weddings, exactly once each, no "sample" label.
- **Admin identity:** amiinblack899@gmail.com, Google sign-in only. Every admin screen shows the signed-in email and a working **Sign out** that returns home.
- **Mobile first:** single column, tap targets ≥44px, no horizontal scroll, links wrap (`.break-link`), buttons stack full-width in cards when narrow. Desktop: content max `.wrap-wide`, cards in 2–4 column grids as noted.

---

## 1. `/invitations` — Invitation page (public)

**Purpose:** the invitations, only the invitations. A visitor sees the weddings and can open their own invitation. Nothing else.

**Sections, top to bottom — only these:**
1. Top nav.
2. Page head, centred: eyebrow `INVITATIONS`, H1 `Wedding invitations` ("invitations" in emerald italic), one short line: `Tap a wedding to see its invitation.`
3. **Invitation cards grid** — one card per wedding (permanent four + Admin-added, soonest first, duplicates removed): design photo (arch crop), bride & groom names, date + time, venue + area, `X days to go`. Whole card tappable; also a `View details` button and `How to get there` ghost button.
4. **Finder card** (small, below grid): heading `Have a link or code?`, one line `Paste the link we sent you, or type your code.`, input + `Find` button. Opens `/invite/<token>`.
5. Footer.

**Wedding detail (tap card):** modal (`.modal-card`) with photo, names, date/time, countdown, venue, location, route explanation in words, separate `Open in Google Maps` button (route from visitor's location, no fixed origin), wedding switcher chips, `Back to invitations` close. Benefit line inside: `Payment secure — no one leaves until paid, and no one leaves with 2 people's money.`

**Must NOT be on this page:** hero marketing, wallet chips, two-scans section, guest journey, designs picker, payment-secure section, stats, CTA band, guest names/links/codes, amounts, admin controls. (Those stay on home `/` or Admin.)

**Layout:** mobile 1 column cards, photo top; desktop 2 columns (4 weddings = 2×2) or 3 if more. Finder card full width under grid.

**States:** loading = `Loading invitations…` centred, no layout jump. Error = plain line `Could not load invitations. Please refresh.` plus the four permanent weddings still shown if available. Empty (no weddings at all) = `No weddings yet. Please check back soon.` Finder errors inline under input: empty → `Paste your invitation link, or type your code.`; too short → `That looks too short — paste the full link we sent you.`; unknown code → guest page shows `Invitation not found`, never a crash.

**Buttons:** card/`View details` → modal. `How to get there` → route explanation panel in card + `Open in Google Maps`. `Find` → guest invitation.

---

## 2. `/door` — Door page (admin only, separate page)

**Purpose:** one job — welcome guests in by name at the hall. Not a section inside Admin; its own page, linked from nav and from Admin (`Door page` button).

**Sections, top to bottom — only these:**
1. Top nav.
2. Page head: eyebrow `DOOR`, H1 `Door check-in`, line: `Welcome every guest in by name.`
3. Signed-in bar: admin email + `Sign out`.
4. **Door panel card** (`.door-panel`): 
   - Label `Wedding` + selector (all weddings incl. permanent four; default = next upcoming).
   - Label `Guest code or link` + large input, autofocus, placeholder `Scan or paste the guest's code`. Accepts code, token, or full pasted invite link.
   - Buttons row: `Check` (ghost) and `Check in` (emerald, primary, bigger). Both disabled until wedding + code present; disabled state visibly grey.
5. **Result card** (`.door-result`, appears under panel, `role="status"`):
   - Success check-in: big guest name, `Party of N`, `Checked in HH:MM`, emerald tick. Copy: `Welcome, [name].`
   - Already checked in: name + `Already checked in at HH:MM` amber — never double-count.
   - Check only (no check-in): name, party size, `Not checked in yet`.
   - Wrong wedding: red/amber `This invitation belongs to a different wedding — not valid at this door.`
   - Blank invitation: `Blank invitation — guest must fill their name first.`
   - Not found: `Invitation not found. Check the code and try again.`
   - `Next guest` button clears code + result, refocuses input.
6. Footer.

**Must NOT show:** guest phone, guest photo, payout/amount/payment status, guest list, money controls. Door result = name, party size, checked-in state only.

**Layout:** mobile single column, panel full width, Check/Check in side by side (Check in wider). Desktop panel centred, max ~560px.

**States:** signed out → card `Sign in to open the door` + `Sign in with Google` button, nothing else usable. Wrong email → `This email is not an admin.` + sign out. Loading weddings → selector disabled with `Loading weddings…`. Busy → buttons show `Checking…`, no double submit.

---

## 3. Admin — "Invitations made" list (inside `/admin`, signed in)

**Purpose:** fix the complaint "I cannot see the link or the list of invitations we made — only download CSV." The list is on screen, prominent, right under **Add invitations** (`#make-invitations`), heading **`Invitations made (N)`** with N = real count for the selected wedding. CSV stays, small and secondary.

**Admin page order (relevant part):** page head (email, `Door page`, `Payments page — who is waiting`, `Sign out`) → wedding selector cards → stats row (Invitations made / Filled details / Not filled yet / Checked in / Paid / Guest limit / Spots left) → **Add invitations** card → **Invitations made (N)** card → Get paid open/close control → wedding details/settings → activity/orders.

**Invitations made card, top to bottom:**
1. Heading `Invitations made (N)` + line: `Every guest's link, photo and two private scans — ready to send.`
2. Toolbar: search input (`Search name, phone or code`), filter chips `All · Filled · Not filled · Checked in · Waiting to be paid · Paid`, small ghost buttons `Guests CSV` and `Payments CSV` (secondary, right side — never the only thing visible).
3. **One row/card per guest invitation** (`.guest-row.invitation-row`), each showing ALL of:
   - **Their own invitation photo thumbnail** (`.invite-thumb`): design photo + bottom strip with `Dear [guest name]` (or `Dear your name` if blank) and **their two private scans** in the strip: `1 · Door` and `2 · Get paid`. Tap a scan → enlarge modal (`Private scan — this scan belongs to this guest alone.`, `Back to invitations`).
   - Guest name or `Blank invitation`, guest photo thumbnail if they added one (admin list only), badges: `Filled`/`Not filled`, `Checked in`/`Not checked in`, `Paid`/`Waiting to be paid`/`Not paid yet`, phone if filled.
   - `Code XXXX` and status line.
   - **Their private link, visible as text** (full URL, wraps): label `Their private link:` + tappable link.
   - Actions: `Open` (ghost), `Copy link` (ghost, feedback `Invitation link copied for [name].`), `WhatsApp` (emerald, opens wa.me with message containing the full link), `Download photo` (ghost, downloads THIS guest's composite photo with both their scans + their name baked in). Secondary admin actions (Check in / Mark paid / Lock / Unlock / Delete) smaller, Delete asks confirm.
4. Newly made invitations (from Add invitations submit) appear at top of this list immediately with link + Copy/WhatsApp/Open, no page reload.

**Uniqueness rule:** every guest's link, door scan and get-paid scan are generated from that guest's own token — two guests never share a scan. Download photo for guest A must not contain guest B's scans or name.

**Must NOT:** hide links behind CSV or copy-only buttons; show guest phone/photo inside the invitation thumbnail; list another wedding's guests; show this list when signed out.

**Layout:** mobile rows stack — thumbnail left/top, details, link, actions wrap 2 per row. Desktop thumbnail left (~120px), details centre, actions right.

**States:** empty = `No invitations yet for this wedding. Add your first invitations above, then send each guest their link on WhatsApp.` Search/filter no match = `No invitations match. Clear search.` Loading = `Loading invitations…`. Error = plain message + `Try again` reloads list. Permanent wedding selected with no guests yet → same empty state + note invitations can be added for it (or `Create this wedding to manage guests` if it is not yet a managed wedding — whichever the build does, the path must be obvious, not a dead end).

---

## 4. `/payments` — Payments page (admin only, separate page)

**Purpose:** run the 5-minute rule. See who requested, who is getting late, pay them, mark paid. Linked from nav (admin styling) and Admin (`Payments page — who is waiting`).

**Sections, top to bottom — only these:**
1. Top nav.
2. Page head: eyebrow `PAYMENTS`, H1 `Every guest paid in five minutes`, line: `The family holds the money safely until we pay the guests ourselves. No one leaves until paid.`
3. Signed-in bar: email + `Sign out`.
4. **Wedding selector:** `All weddings` + each wedding (incl. permanent four). Default `All weddings` so nothing urgent hides.
5. **Summary stats row:** `Waiting` count · `Getting late / Late` count · `Paid` count · `Amount waiting` total $.
6. **Filter chips:** `Waiting · Late · Paid · All` (default Waiting) + `Refresh now` ghost button. List auto-refreshes every 15s; timers tick every 1s without reload.
7. **Payout cards list** (`.payout-card`), waiting sorted **oldest request first** (most urgent on top). Each card:
   - Top row: guest name (big), wedding names, amount `$X` big right.
   - Details: wallet `EVC Plus`/`eDahab`/`Jeeb`, holder name, phone + `Copy number` button (feedback `Number copied.`), `Requested HH:MM`.
   - **Timer, big and readable:** time left to 5:00 as `4:32 left`, plus elapsed `waiting 0:28`.
   - Status pill + card border colour by threshold (below).
   - `Mark paid` emerald button (full width mobile). Tap → inline confirm in card: `You sent $X to [phone]?` `Yes, paid` / `Not yet`. Confirm → card moves to Paid, feedback in card, counts update, guest sees Paid on their page.
   - Paid cards: `Paid HH:MM · paid in M:SS`, muted, no Mark paid button.
8. Footer.

**Timer thresholds (from request time, 5:00 promise):**
- **Waiting / on time:** more than 2:00 left → emerald pill `Waiting`, normal border.
- **Getting late:** 2:00–0:01 left → amber pill `Getting late`, amber border, timer amber.
- **Late:** past 5:00 → red pill `LATE by M:SS`, red border, timer red counting up. Late cards stay top of Waiting list.
- Paid after 5:00 shows `Paid late · paid in M:SS` so the record is honest.

**Must NOT:** be visible signed out; show requests from a wedding not selected (except All); let Mark paid fire twice; claim the site sent money — copy stays manual-truth: admin sends, then marks. No technical words.

**Layout:** mobile 1 column cards, timer + amount prominent, Mark paid full width. Desktop 2 column grid, stats 4 across.

**States:** signed out → `Sign in to see payments` + Google button. Empty waiting = `No one is waiting. Every guest who asked has been paid.` Empty late = `No late requests. The five-minute rule is holding.` Loading = `Loading payments…`. Error = plain line + `Refresh now`. New request arriving while page open appears within 15s at correct sorted position with timer already counting from its real request time.

---

## 5. Acceptance checklist (Agency 3: tick pass/fail, phone 360px + desktop)

**Global**
1. [ ] Nav on every page, one row on mobile: Invitation, Order, Door, Payments, Make invitations, Admin; active page marked.
2. [ ] White + deep emerald everywhere; English only; word "sample" nowhere on site.
3. [ ] No visitor/guest screen says "payment locked" or technical words; benefit lines present where money is mentioned.
4. [ ] Four permanent weddings appear exactly once each, beside Admin-added weddings.
5. [ ] Signed-in admin email + working Sign out (returns home) on Admin, Door, Payments.

**Invitations page**
6. [ ] `/invitations` shows ONLY: head, invitation cards, finder, footer — no hero/wallets/journey/designs/CTA/stats.
7. [ ] Each card: photo, names, date, venue, days to go; tap opens detail modal with route words + separate Google Maps button + wedding switcher.
8. [ ] Finder accepts pasted link and bare code; bad input gives inline plain error, no crash.
9. [ ] No guest names, links, codes or amounts anywhere on `/invitations`.

**Door page**
10. [ ] `/door` is its own page (nav Door does not land inside Admin); signed out shows only sign-in card.
11. [ ] Wedding selector + code input + Check + Check in; accepts code and pasted link.
12. [ ] Check in success shows name, party size, time; second check-in says already checked in, no double count.
13. [ ] Wrong-wedding, blank and unknown codes each give their exact plain message; result never shows phone/photo/payment.
14. [ ] `Next guest` clears and refocuses for the next person.

**Admin invitations made**
15. [ ] `Invitations made (N)` list sits right under Add invitations; N matches real rows for selected wedding.
16. [ ] Every row shows: own photo thumbnail with Dear-name strip, both private scans (1 Door, 2 Get paid), name/blank, badges, code, and the full private link as visible text.
17. [ ] Two different guests have different links and different scans (compare thumbnails + enlarge modal).
18. [ ] Open, Copy link (with feedback), WhatsApp (message contains full link), Download photo all work per guest; downloaded photo has that guest's name + both their scans, no guest phone/photo in it.
19. [ ] Search + Filled/Not filled/Checked in/Waiting/Paid filters work; empty and no-match states show the spec lines.
20. [ ] CSV buttons exist but are small/secondary; list is fully usable without downloading anything.
21. [ ] Making invitations adds them to the list immediately, no reload; switching wedding swaps the list (no cross-wedding guests).

**Payments page**
22. [ ] `/payments` separate page, admin only; signed out shows only sign-in card.
23. [ ] Summary counts + amount waiting match the cards; wedding selector incl. All weddings works.
24. [ ] Waiting list oldest first; each card: name, wedding, amount, wallet, holder, phone + Copy number, requested time, live timer.
25. [ ] Thresholds correct: >2:00 left emerald Waiting; ≤2:00 amber Getting late; past 5:00 red LATE by M:SS counting up.
26. [ ] Mark paid asks inline confirm, then card becomes Paid with paid time + duration, counts update, guest page shows Paid; cannot mark twice.
27. [ ] Auto-refresh ≤15s brings new requests in sorted, timers tick each second, no manual reload needed.
28. [ ] Empty states show spec lines; late filter shows only late; paid-late record is honest.

**Regression**
29. [ ] Home, Order, guest invite link, Get paid open/close still work as before; money hidden from guests until admin opens it.
30. [ ] No horizontal scroll / broken layout at 360px on `/invitations`, `/door`, `/admin`, `/payments`.
