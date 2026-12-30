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

---

## 6. Couple photo inside the invitation photo + one-tap WhatsApp photo & link (30 Dec voice call)

User's words: *"The invitation photo should have the second photo of the wedding couples inside it. Each and every meher wedding has its own photo. The photo inside there should also be the photo inside the invitation photo."* And: *"Why are we not able to send the photo and the link to WhatsApp at the same time? I don't need to select the photo from phone."*

### 6.1 The couple photo inset — every wedding's own photo, inside its invitation

**Rule:** every meher wedding has its own couple photo. That exact photo — as it is, no filter, no recolour, no stretching, no AI change — sits **inside** the invitation photo as a framed second photo. Sultan's invitation carries Sultan & Nafisa's exact photo; Hodan's carries Hodan & Ahmed's; never another couple's photo, never a stock photo, never the guest's own photo.

**Where it appears (all four, same look, same position):**
1. Admin "Invitations made" thumbnail for every guest of that wedding.
2. Guest invite page invitation photo.
3. Downloadable composite photo (baked into the PNG).
4. The photo sent to WhatsApp (it is the same composite file, §6.2).

Public `/invitations` cards and homepage stay as they are (design photo only) — the inset belongs to the guest's personal invitation photo.

**Placement and shape (professional, never covering what matters):**
- The design photo fills the top area as today; the dark bottom strip (Dear guest name, date/venue, `1 · Door pass`, `2 · Get paid` scans) is untouched. The inset lives **entirely inside the design area** — it never overlaps the strip, the guest's name, or either scan.
- Centred horizontally. Its bottom edge sits a small margin above the strip (composite 900px wide: 28px; screens: same proportion).
- Arch shape: fully rounded top, softly rounded bottom corners (composite: top radius = half the inset width, bottom radius 18px), like a mihrab/arch portrait frame — matches the site's arch artwork.
- Size: inset width = **30% of the invitation width** (composite: 270px), height in **4:5 portrait** (composite: 338px). On the 200px Admin thumbnail that is a 60px-wide portrait — clearly recognisable, not crowding the design. Same 30% / 4:5 proportions on guest page and composite so what Admin sees is exactly what the guest receives.
- Frame: 6px white inner border + 2px deep-emerald outer line + soft shadow, so it reads as a placed photograph on any design colour.
- The couple photo inside the frame is shown **whole and exact**: fitted inside the arch on a white matte if its shape differs — faces are never cropped off, the photo is never stretched. No text, logo or scan is drawn over it.

**Source of the photo, per wedding:**
- Admin uploads it once per wedding (existing couple-photo upload in wedding settings, `couple_photo_url`). Every guest invitation of that wedding then carries it automatically — Admin does nothing per guest.
- Helper line under that upload: `Add the couple's photo and it will appear inside every invitation photo for this wedding.`
- **Permanent four:** until Admin uploads a real couple photo, each one's inset source is its own design photo — Nafisa & Sultan → design-1, Hodan & Ahmed → design-2, Fadumo & Yusuf → design-3, Amina & Khalid → design-4 — shown exact inside the arch over their design. If Admin later uploads a couple photo for that wedding, the uploaded photo becomes the inset and the design background stays.
- Changing the couple photo updates thumbnails, guest pages and future downloads/shares for that wedding only; other weddings are untouched. Already-sent WhatsApp photos do not change (they are files already sent).

**Fallbacks (calm, never broken):**
- No couple photo and not a permanent wedding → no inset, no empty frame, no silhouette placeholder; the invitation looks exactly as it does today.
- Couple photo fails to load on screen → inset hides itself; no broken-image icon, page otherwise normal.
- Couple photo fails while making the composite → photo still downloads/sends with name + both scans, and Admin/guest sees: `The couple photo could not be added this time. Your invitation photo and scans are ready — try again for the full photo.` (Scans missing still fails loudly as today; the inset never blocks sending.)

**Must NOT:** put the guest's photo or phone inside the invitation photo (name only, as always); use one wedding's couple photo on another wedding; cover the Dear-name line or scans; add "sample" wording; make Admin add the photo guest by guest.

### 6.2 One tap: send photo + link to WhatsApp together

**Why it did not work before (plain truth for the build):** a `wa.me` link can only carry written text — WhatsApp links cannot attach a photo. The fix is the phone's own share sheet: the site makes the guest's invitation photo file itself, in the browser, and hands photo + message together to WhatsApp. Admin never opens the gallery and never selects a photo from the phone.

**Button (per guest row in Admin "Invitations made"):**
- Primary, emerald, first action: **`WhatsApp photo + link`**
- Helper line under the actions, small muted: `One tap makes this guest's photo and opens WhatsApp — no choosing from your gallery.`
- Existing actions stay, smaller: `WhatsApp link only` (today's wa.me button, renamed), `Copy link`, `Download photo`, `Open`.

**Flow:**
1. Admin taps `WhatsApp photo + link` for a guest.
2. Button shows busy state `Making photo…` (disabled, no double-tap) while the site builds that guest's composite PNG in memory — design photo + couple inset (§6.1) + Dear-name strip + their two private scans. Nothing is downloaded to the gallery and nothing is picked from the phone.
3. The phone share sheet opens with the photo file and this caption ready:
   `Assalamu alaikum [guest name]! You are invited to the meher of [groom] & [bride] on [date] at [venue]. Your personal invitation is here: [full invite link] — open it to see your invitation photo, fill in your details, and keep your door pass safe. We look forward to welcoming you.`
   (Blank invitation: greeting without a name, same as today.)
4. Admin chooses WhatsApp and the guest's chat, taps send. Photo and link arrive together in one message — photo on top, link in the caption under it.
5. Back in Admin the button returns to normal. The site never claims "sent" — it cannot know; no badge changes.

**Honest limits, designed around:**
- The share sheet cannot pre-select the guest's WhatsApp chat (phone platform rule), even when Admin saved the guest's number. Admin picks the chat in WhatsApp. `WhatsApp link only` still opens that guest's number directly when a phone is saved — that is why it stays.
- File name: `invitation-[guest name or blank]-[groom]-[bride].png`; keep the PNG reasonably small (target under ~2 MB) so WhatsApp sends it fast.

**Fallbacks and errors:**
- Share sheet with files not available (most desktop browsers, older phones): one tap still does the most possible — downloads the photo, opens WhatsApp with the caption + link already written, and shows in Admin: `Photo downloaded. In WhatsApp, attach the photo you just downloaded — the message and link are already written.` This is the only case with an extra attach step, and the copy says so plainly.
- Admin closes the share sheet without sending: no error, no message, button resets. Tapping again works.
- Photo cannot be made (scans not ready / canvas failure): plain line `Could not make the photo this time. Try again, or use WhatsApp link only.` — link-only and Copy link keep working.
- Couple inset missing/failed: share proceeds per §6.1 fallback; never block the send for the inset.

**Must NOT:** send any guest another guest's photo, scans or link; open the phone gallery/file picker at any point; require Admin to download first on a phone that supports sharing files; claim the message was sent; put the guest's phone number or photo inside the shared photo.

### 6.3 Acceptance checklist — addendum (Agency 3, continues §5 numbering)

31. [ ] Sultan & Nafisa invitation (Admin thumbnail, guest page, downloaded PNG) shows their exact photo inside the arch inset; Hodan, Fadumo and Amina invitations each show their own — no couple's photo on another wedding.
32. [ ] Inset is centred in the design area, arch-shaped, white + emerald frame, ~30% width, 4:5; it covers neither the Dear-name line, date/venue, nor either scan, at 360px and desktop.
33. [ ] Couple photo is exact: not stretched, not filtered/recoloured, faces not cropped; guest photo/phone nowhere in the invitation photo.
34. [ ] Wedding with no couple photo: invitation shows no inset and no empty frame, everything else unchanged; uploading a couple photo in Admin adds the inset to that wedding's invitations only.
35. [ ] Downloaded composite and Admin thumbnail and guest page all show the same inset in the same place (compare side by side).
36. [ ] `WhatsApp photo + link` is the primary emerald action per guest, with the helper line; `WhatsApp link only`, Copy link, Download photo, Open still present.
37. [ ] On a real phone: one tap → `Making photo…` → share sheet with the guest's photo + caption containing the full personal link → WhatsApp receives photo and link together in one message; gallery/file picker never opens.
38. [ ] Two guests shared one after the other: each WhatsApp photo has that guest's own name + own two scans + own link; no mix-up.
39. [ ] Cancelling the share sheet: no error, button resets, nothing marked sent; tapping again works.
40. [ ] Desktop/no-file-share fallback: photo downloads, WhatsApp opens with caption written, Admin shows the plain attach instruction; photo-making failure shows its plain line and link-only still works.

---

## 7. Invitations must survive refresh — persistence and honest counts (30 Dec voice call)

User's words: *"We are making about ten invitations and now when we refresh we have zero invitations here."*

**The rule, plain:** invitations Admin makes are saved for real, and Admin always sees the truth. Refreshing the page, closing and reopening Admin, or switching away and back must never make made invitations disappear, and the screen must never show `0` when invitations exist. If something did not save, the site says so honestly at the moment it happens — it never shows success first and loses the invitations later.

### 7.1 Refresh keeps the same wedding, same list, same count

- Admin remembers which wedding was selected. Refresh (or reopening `/admin`) returns to **that same wedding**, with the same `Invitations made (N)`, the same rows, the same stats — nothing resets to the first wedding or to an empty list.
- While the list is loading after refresh, show `Loading invitations…` — **never flash `Invitations made (0)` or the empty state** before the real count arrives. Zero is only shown when the loaded answer really is zero.
- If the remembered wedding no longer exists (deleted), land on the first wedding and show a plain line: `That wedding is no longer here, so we opened [names] instead.` Never a silent switch.
- The same memory applies to the wedding choice on `/door` and `/payments` where practical, so Admin is never quietly looking at a different wedding than the one they think.

### 7.2 Making invitations: success only after saved

- Tapping Add invitations shows a busy state on the button (`Making invitations…`, disabled, no double-tap) until the invitations are actually saved.
- **Success is shown only after the save is confirmed.** Then: the new invitations appear at the top of Invitations made (as §3), the heading count goes up by the number made, and a short confirmation line shows, e.g. `10 invitations made for [groom] & [bride]. They are saved — refresh and they will still be here.` The count in the heading, the stats row, and the wedding switcher (§7.4) all agree.
- No invitation row, link, scan or "Just made" strip is ever shown for an invitation that has not been saved. What Admin can copy or send on WhatsApp always exists for real.

### 7.3 When saving fails: honest error, nothing lost quietly

- If the save fails (network, server, limit reached), Admin sees a plain error at the Add invitations card, e.g. `These invitations were not saved. Check your connection and tap Make invitations again.` — the word **not saved** is always there. No success line, no new rows, count unchanged.
- The form keeps what Admin typed (names, phone, count) so retrying is one tap, not re-typing.
- Partial saves are stated exactly, never rounded up: e.g. `6 of 10 invitations were saved. 4 were not — tap Make invitations again for the rest.` The list and count show the 6 that exist.
- Guest-limit refusal is its own plain line naming the numbers, e.g. `This wedding's guest limit is [limit] and [N] invitations are already made, so these were not added. Raise the limit below if you need more.`
- Loading the list failing is different from an empty list: show `We could not load the invitations for [groom] & [bride].` + `Try again` — never the empty state, never `0`.

### 7.4 Wedding switcher: which wedding, and how many, always obvious

- Every wedding in the Admin switcher shows, on its card/chip: couple names, date, and its invitation count — e.g. `Nafisa & Sultan · 14 Aug 2027 · 10 invitations` (or `No invitations yet` instead of `0 invitations`). Admin can see where the invitations are without opening each wedding.
- The selected wedding is unmistakable (emerald filled state + `Selected` or check mark), and the Invitations made heading area repeats it: `Invitations made (N)` with a line under it naming the wedding, e.g. `For [groom] & [bride] — every guest's link, photo and two private scans, ready to send.`
- Switching wedding swaps the whole list and count together, with `Loading invitations…` in between — the previous wedding's rows never linger under the new wedding's name, and the new count never shows before its rows load.
- Counts in the switcher update immediately when invitations are made or deleted, without refresh.

### 7.5 Empty states: zero explains itself

Zero must never look like lost work. Exact lines by case:

- **This wedding truly has none yet, others do:** `No invitations yet for [groom] & [bride]. Your other weddings have [total] invitations — tap a wedding above to see them, or add invitations for this wedding above.`
- **No wedding has any yet:** `No invitations yet. Add your first invitations above, then send each guest their link on WhatsApp.` (as §3)
- **Search/filter matches none:** `No invitations match. Clear search.` (as §3 — unchanged)
- **Still loading:** `Loading invitations…` only — no count, no empty line (§7.1).
- **Load failed:** the §7.3 load-error line + `Try again` — never an empty state.

**Must NOT:** show success before the save is confirmed; show `0`/empty while loading or after a load error; silently switch wedding on refresh; keep typed form values only on success and wipe them on failure; let heading count, stats, and switcher count disagree; make Admin guess which wedding a zero belongs to.

### 7.6 Acceptance checklist — addendum (Agency 3, continues §6 numbering)

41. [ ] Make ~10 invitations for a wedding, refresh Admin: same wedding still selected, `Invitations made (10)`, same 10 rows/links/scans; no `0` or empty state flashes while loading.
42. [ ] Close Admin and reopen it: same wedding, same list and count as before.
43. [ ] Add invitations button shows `Making invitations…` and cannot double-submit; success line + new rows + count increase appear only after the save is confirmed.
44. [ ] Simulated save failure (offline/server error): plain `not saved` error, no success line, no new rows, count unchanged, form values kept for one-tap retry.
45. [ ] Partial save / guest-limit refusal states the exact numbers saved vs not saved; list shows only what exists.
46. [ ] Switcher card for every wedding shows names + date + its own invitation count (`No invitations yet` when none); selected wedding is unmistakable and named under the Invitations made heading.
47. [ ] Wedding with invitations vs wedding with none: switching swaps list + count together with loading state between; the empty wedding shows the §7.5 line pointing to where the invitations are — zero never looks like lost work.
48. [ ] Heading count, stats row, and switcher count agree at all times, including right after making and deleting invitations, without refresh.
49. [ ] List load failure shows the load-error line + `Try again`, never `0` or the empty state; retry restores the real list.
50. [ ] Remembered wedding deleted: Admin lands on another wedding with the plain "no longer here" line, not a silent switch or a crash.

---

## 8. Modern, smooth, premium feel — interaction design (30 Dec voice call)

User's words: *"Clicking is actually not smooth. It kind of looks like an old kind of fashion."*

**Supersedes:** the earlier "old UI look" direction, for interaction feel and surface styling. The site must feel like a modern premium product — instant, fluid, polished on a phone. **Kept unchanged:** white background + deep emerald brand, English only, top nav, the whole guest/payment/door system, benefit copy rules, design-photo + bottom-strip + couple-inset invitation. **No animated invitation openings** return — motion here is small, fast, functional polish, never a show guests must wait through.

### 8.1 Instant tap feedback — every tap answers in under 100ms

- Every tappable element (button, card, chip, nav link, row action) shows a visible response **within 100ms of the tap**, before any network or page change completes. No tap ever feels ignored or dead.
- Buttons: press state = scale down slightly (`scale 0.97–0.98`, ~120ms ease-out) + a touch deeper emerald/neutral fill; release springs back (~160ms). **No ripple effect** — clean scale + shade only.
- Cards and list rows that are tappable: press state = background tint to soft emerald-grey + scale `0.99`; the whole card is the tap target, minimum height 48px.
- Busy actions (Making invitations…, Making photo…, Mark paid): button swaps label + small spinner **immediately on tap**, disabled against double-tap, width does not jump.
- Tap targets minimum 44×44px everywhere, with spacing so adjacent actions (WhatsApp / Copy / Download) never mis-tap.
- No 300ms tap delay, no double-tap zoom on controls; scrolling stays buttery — momentum scroll, no scroll-jacking, no horizontal sideways scroll at 360px.

### 8.2 Page, tab and wedding-switch transitions

- Navigating between pages (Home / Invitations / Door / Payments / Admin / Order): content cross-fades + rises 6–8px over **180–240ms ease-out**. No blank white flash, no hard cut, no sliding whole pages sideways.
- Top nav active state moves smoothly: emerald pill/underline glides to the new tab (~200ms), it does not blink off/on.
- Wedding switching (Admin, Door, Payments, homepage details): old content fades down 120ms, skeleton (§8.3) holds the space, new content fades up — heading, count and rows change **together**, never one before the others (extends §7.4).
- Modal (wedding details, invitation preview): backdrop fades in 160ms, panel scales `0.96 → 1` + fades 200ms ease-out; on phones it presents as a **bottom sheet** sliding up 260ms with a grab handle, swipe-down / backdrop tap / close button all dismiss, exit 180ms. Focus moves into the sheet and returns to the tapped card on close.
- Toasts/confirmation lines slide up 200ms, stay readable, dismiss themselves; errors shake **never** — they fade in with the plain words (§7.3).

### 8.3 Loading: skeletons, never blank, never zero

- Every loading surface shows **skeleton shimmer** in the exact shape of what's coming: wedding cards, invitation rows (thumbnail block + name line + action pills), stats row, payments list. Shimmer = soft grey sweep ~1.2s loop, subtle, not flashing.
- Skeleton space is reserved at final size: when real content arrives, **nothing jumps** (no layout shift, §8.7).
- §7 rules stand inside the new skin: loading never shows `0`, the empty state, or the previous wedding's rows; `Loading invitations…` may sit under the skeleton but the skeleton is what Admin sees first.
- Images (design photo, couple inset, thumbnails) fade in 200ms when loaded over a soft emerald-grey placeholder at reserved aspect ratio — never pop in pushing text down, never a broken-image icon; failed image = calm placeholder, no crash (extends §6 fallback).

### 8.4 Sticky glass top nav

- Top nav sticks on scroll with a **frosted glass** bar: white at ~80% opacity + backdrop blur, hairline emerald-grey bottom border, soft shadow appearing only after scrolling starts.
- Brand mark + name left, links in one row visible on mobile (no hamburger hiding the main pages), active link = emerald pill with white text gliding per §8.2; inactive = deep grey-green text, press state per §8.1.
- Nav height compact (~56–60px); page content never hides under it; safe-area padding on notched phones.
- Sign-out / Admin entry stays reachable in the nav area on admin pages, same modern styling — never an old-looking plain text link.

### 8.5 Modern surfaces: cards, radius, shadow, spacing, type

- Cards: white, radius **16–20px**, 1px soft border (emerald-tinted grey), layered soft shadow (small offset, large blur, low opacity) — depth without heaviness. No hard grey boxes, no square corners, no flat old-table look anywhere.
- Spacing rhythm: 4px base scale; generous card padding (16–20px), section gaps 24–32px, consistent page side padding 16px phone / 24px+ desktop, max content width so lines stay readable.
- Typography: one modern sans family throughout; clear scale (page title ~28–32px semibold, section ~20px, body 15–16px, small/meta 13px); couple names and counts semibold emerald-dark; meta text muted grey-green; line-height 1.45–1.6; numbers (countdown, timers, amounts) tabular so digits never wobble.
- Emerald used as accent, not paint: primary buttons, active states, selected wedding, key numbers. Backgrounds stay white / very soft emerald tint sections. Status pills (Waiting / Getting late / LATE / Paid / Checked in) = soft tinted pill + dot, modern, readable at a glance.
- Inputs: 48px tall, radius 12px, soft border, emerald focus ring (§8.6), floating or top label in small semibold; error = red-tinted border + plain line under the field, never an alert box.
- Buttons hierarchy: primary = filled emerald, radius 12–14px, semibold white text; secondary = white with emerald border/text; quiet = tinted soft background. One primary action per card/row area (e.g. `WhatsApp photo + link`).

### 8.6 Wedding switcher, Admin list, focus and accessibility

- Wedding switcher becomes a **segmented control** feel: a soft tinted track holding wedding segments (names + date + invitation count per §7.4); selected segment = white/emerald raised pill with shadow that **slides** to the new selection (~220ms); scrollable horizontally only if weddings overflow, with the selected one scrolled into view — never sideways page scroll.
- Admin Invitations made rows: modern list cards — rounded thumbnail (with couple inset) left, guest name + code + status pills centre, actions as compact pill buttons right/below on phone; row press/hover tint; new rows animate in (fade + rise, staggered max ~40ms apart, capped) so Admin sees what was just made; deleted row fades/collapses out, count updates in the same motion.
- Payments rows: timer digits tabular, pill colour shifts Waiting → Getting late → LATE with a soft 300ms colour transition, never a blink; Mark paid press feedback instant, row settles to Paid state without page reload.
- Focus states: visible emerald ring (2px + offset) on keyboard/tap focus for every control; never `outline: none` without a replacement.
- **Reduced motion respected:** `prefers-reduced-motion` turns off scale/slide/shimmer movement — instant fades or none, skeleton becomes static soft blocks; everything still fully usable.
- Contrast: body text and pills meet readable contrast on white; emerald text only at sizes/weights that stay legible; touch targets per §8.1.

### 8.7 Performance budget — smooth means fast, not just pretty

- **No layout shift:** reserved aspect ratios for every photo/thumbnail/inset, skeleton sizes = final sizes, button widths stable through busy states, countdown/timer digits tabular. Target: content does not move after it appears.
- **No re-render storms:** the 1-second countdown/timer tick re-renders only the digits that change — never the whole page, hero, wedding list or Admin rows (the Sultan photo sudden-change class of bug must stay dead). Hero wedding locked once (§5), photos never swap on tick.
- Images: thumbnails lazy-load below the fold, sized to their display box (no full-size photo in a 60px thumb), modern format; hero/design photo prioritised so first paint is the invitation, not a blank.
- Nav links **prefetch** their pages so tapping Home/Invitations/Door/Payments/Admin feels instant; page transitions (§8.2) start on tap, data skeletons fill in — never wait for network to show movement.
- Motion stays on transform/opacity only (GPU-smooth 60fps on a mid phone); no animating width/height/top except the bottom-sheet/modal entrances; shadows static, not animated per frame.
- First load on a mid phone: nav + hero + first cards visible fast, skeleton for the rest; no long white screen, no spinner-only page.

**Must NOT:** bring back animated invitation openings or any guest-facing show; use ripples, bounce/elastic gimmicks, or slow (>300ms) transitions that make Admin wait; hide main pages behind a hamburger; let polish change any system rule (two scans, one wedding per guest, Get paid hidden until unlock, success only after saved, honest errors); show blank/zero while loading; shift layout after load; re-render the page on every second tick; break 360px layout or reduced-motion.

### 8.8 Acceptance checklist — addendum (Agency 3, continues §7 numbering)

51. [ ] Every button/card/nav tap shows visible press feedback within ~100ms (scale + shade, no ripple); busy buttons swap label/spinner instantly, cannot double-tap, width does not jump.
52. [ ] Page/tab navigation: content fades+rises 180–240ms, no blank flash or hard cut; nav active pill glides; prefetched pages feel instant.
53. [ ] Loading everywhere = skeleton shimmer in final shape (cards, invitation rows, stats, payments); never blank, never `0`/empty/previous wedding while loading (§7 holds in the new skin).
54. [ ] Sticky glass top nav: frosted blur bar, one row on mobile with all main pages, active emerald pill, content never hidden under it, shadow only after scroll.
55. [ ] Modern surfaces at 360px and desktop: 16–20px radius cards, soft layered shadow, consistent spacing/type scale, tabular numbers, status pills readable; nothing looks like an old grey table/form.
56. [ ] Wedding switcher = segmented control with sliding selected pill showing names + date + counts; switching swaps heading/count/rows together with skeleton between.
57. [ ] Admin invitation rows: thumbnail with inset, name/code/pills, pill actions; new rows animate in, delete animates out, counts update in the same motion; payments timer/pill colour transitions smoothly, Mark paid settles without reload.
58. [ ] Modal = centred scale/fade on desktop, bottom sheet with grab handle on phone; backdrop/close/swipe dismiss; focus enters and returns to the tapped card.
59. [ ] No layout shift: photos/thumbnails/insets load into reserved space and fade in; text does not move; countdown/timer tick changes only digits — hero photo and lists never swap or flicker on tick.
60. [ ] Focus ring visible on all controls; `prefers-reduced-motion` disables scale/slide/shimmer movement with everything still usable; 44px+ tap targets, no mis-taps between row actions, no sideways scroll at 360px.
