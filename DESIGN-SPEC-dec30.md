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

---

## 9. Casuumad: persistent admin sign-in, homepage gate, guest privacy, SEO (1 Jan 2027)

User's words (voice fragments, 1 Jan 2027): *"admin to be signed as soon as he signs… whole time as he just signed"* · *"password of the site to be the homepage"* · *"[no one] should see the homepage except when he's going through his link"* · *"Continue that now and also build SEO things."* Later the same day: the website name is **"Casuumad"** (spelling confirmation pending).

**Interpretation this spec builds to (parent-confirmed):** (1) Admin signs in with Google **once** and stays signed in the whole time — refresh, reopen, come back tomorrow: straight in, no repeated sign-in, until Admin deliberately signs out. (2) The homepage is the gate: the public and guests do **not** see the wedding list or homepage wedding content; the homepage shows the admin Google sign-in gate plus public marketing/SEO copy; a signed-in admin sees the full homepage including weddings. A guest's personal invite link bypasses the gate to **only their own invitation**. (3) Full SEO for the public pages. There is **no invented shared site password** — the existing Google admin sign-in is the password of the site. No email+password accounts anywhere.

### 9.0 Brand: Casuumad (spelling pending — one-place change)

- The website name is **Casuumad** everywhere a name appears: top-nav logo lockup, footer, page titles, metadata, Open Graph/Twitter, structured data, manifest, favicon alt/aria labels, error pages, invitation photo strip/arch text, WhatsApp caption if it names the site. **Spelling is pending user confirmation**, so the name must live in **one** shared constant (e.g. `SITE_NAME = "Casuumad"` in a client-safe brand module) that every surface imports — changing the spelling later is a one-line change plus regenerating the OG image/favicon if they carry the word. No hard-coded copies of the name scattered through pages.
- Logo lockup: existing rings tile (deep emerald) + `Casuumad` (brand name line) + sub-line `Meher Invitation · Sooryo`. Footer: `© 2027 Casuumad · Mogadishu, Somalia` (year dynamic or current year — never a stale hard-coded year). Brand aria-label: `Casuumad home`.
- Every occurrence of the old name "Meher & Wedding" in §§0–8 of this spec now reads **Casuumad**. The live domain stays `https://meher-invitations.vercel.app` until the user chooses a Casuumad domain — canonical/OG URLs use the real live domain (§9.9), never a guessed Casuumad domain.
- English only still holds; "Casuumad" is a proper name, the one exception. The word "sample" still never appears. Benefit copy rules unchanged: **"Payment secure." · "No one leaves until paid." · "No one leaves with 2 people's money." · "The family holds the money safely until we pay the guests ourselves."** Never "payment locked", never claim instant/automatic payment (Admin pays guests manually, then marks Paid), never fake reviews/ratings/customer counts.

### 9.1 What this section supersedes

- §0 top nav "always … Invitation · Order · Door · Payments · Make invitations · Admin" → nav now depends on who is looking (§9.3). Admin links are never shown to the public or guests.
- §1 "`/invitations` — Invitation page (public)" → `/invitations` wedding list is **admin-only** (§9.5). Public/guest see the gate + link finder, no wedding cards.
- §5 checklist items 1, 5, 6, 29 and any earlier "public homepage shows weddings" behaviour → replaced by §9.12 checklist (items 61+). Everything else in §§0–8 stands: multi-wedding separation, one guest token = one wedding, door + Get paid scans, guest fills details once then locked, Get paid hidden until Admin opens it, manual payment + Mark paid, couple-photo inset, WhatsApp photo+link, persistence/honest counts, modern smooth feel (§8).

### 9.2 Admin session: sign in once, stay signed in the whole time

**One shared auth state for the whole site.** A single auth provider at the root owns the session; TopNav, Footer, homepage, `/admin`, `/door`, `/payments`, `/invitations` all read it. No page creates its own Supabase browser client or its own auth listener (see contradiction C2, §9.11). The browser client is a **singleton** with explicit options: session persisted in browser local storage (not session-only storage), automatic token refresh on, OAuth return detection on. Do not change the existing storage key — changing it would sign Admin out on deploy, the exact complaint being fixed.

**Auth states (exact — every screen designs for all five):**

| State | Meaning | What may render |
|---|---|---|
| `checking` | Stored session being read / verified | Marketing + skeletons only. **No** sign-in card flash, **no** wedding/admin data, **no** admin nav links. |
| `signed-out` | No session | Public gate (§9.4). |
| `verifying` | Google session exists, server admin check in flight | Same as `checking`. A Google session alone never unlocks anything. |
| `admin` | Server confirmed approved admin email | Full homepage, full nav, Admin/Door/Payments/Invitations. |
| `not-admin` | Signed in with a Google account that is not an approved admin | Gate + plain line (§9.6). Never wedding data. |

Admin status is decided **by the server** (existing `ADMIN_EMAILS` allowlist via `requireAdmin`), never by a hard-coded email in the client bundle and never by a cached "is admin" flag in local storage. A small server check (e.g. `GET /api/admin/me` → `{ email }`, 401 signed out, 403 not admin, `Cache-Control: no-store`) is the clean way; reusing the gated weddings response is acceptable if the states above still hold. A local-storage hint may choose skeleton shape only — it must never render data before server verification.

**Persistence behaviour (the heart of the user's ask):**

- Sign in once → refresh Admin/Door/Payments/homepage: straight in, same wedding selected (§7.1 memory kept), **no sign-in card flash** (Admin today flashes it — C1), no re-typing, no Google prompt.
- Close the tab/browser, reopen hours or days later on the same device/browser: still signed in, straight in. The app imposes **no idle timeout** and never signs Admin out by itself.
- Token refresh happens silently in the background before expiry, including after the phone was asleep / tab in background: on return to the tab, a near-expiry token refreshes before the next admin action. `TOKEN_REFRESHED` updates the shared state so every page/API call uses the fresh token (Payments' 15-second auto-refresh must never keep using a stale token).
- If an admin API call still returns 401 (token expired mid-action): refresh the session **once** and retry the call **once**, silently. Only if that fails show: `Your sign-in has ended. Sign in again to continue — nothing you saved is lost.` with a Sign in button. Never an infinite retry loop, never a silent failure, never losing typed form values or the on-screen list because of a refresh.
- Sign-in returns Admin to **the page he started from**: homepage gate → `/`, Door → `/door`, Payments → `/payments`, Admin → `/admin` (keeping `#make-invitations` where practical), Invitations → `/invitations`. Today's Door/Payments sign-in dumping Admin into `/admin` with "tap Door above" copy is removed (C3). This requires each return URL to be in the Supabase Auth redirect allowlist — a launch-readiness check (§9.12), not something to assume.
- After OAuth returns, the token/code is consumed and **cleaned from the address bar** (replace history entry) so it never sits in history, screenshots, or a copied link. Tokens never appear in logs, analytics, or page copy.
- Multi-tab: signing in or out in one tab updates other open tabs without refresh. Sign-out in one tab clears admin data in the others too.
- Honest limit (design around it, don't promise magic): if the browser's site data is cleared, a private/incognito window is closed, or Google/Supabase eventually ends the refresh session, Admin signs in again with one Google tap. Copy never promises "signed in forever"; the behaviour is simply: the site never asks again while the session lives.

**Sign out truly ends it:**

- Every admin surface keeps a visible **Sign out** (homepage admin card, Admin, Door, Payments, Invitations admin view).
- Tap Sign out → busy label `Signing out…`, session ended with Supabase (current default global scope kept: it also ends the session on Admin's other devices — deliberate, so a lost phone can be cut off; the button copy stays plain `Sign out`), all in-memory admin data cleared (weddings, guests, payouts, orders, scans), then land on the public homepage gate.
- After sign-out: refresh stays signed out; Back button does not resurrect admin data; `/admin`, `/door`, `/payments`, `/invitations` show the gate; the gated API returns 401 without a token. Remembered wedding-selection ids may stay (ids only, no names) so the next sign-in reopens the same wedding (§7.1) — they reveal nothing on their own.

### 9.3 Navigation and footer: who sees what

| Viewer | Top nav (one row, mobile included) | Footer |
|---|---|---|
| `checking` | Brand + neutral skeleton links (reserved width, no admin links, no Sign in flash) | Public footer |
| Public / signed-out | **Casuumad** brand (→ `/`) · **Order** · **Sign in** (emerald pill, opens Google sign-in) | Brand + benefit line; Product: How it works (`/#how-it-works`), Designs (`/#designs`), Order for your meher; Admin: Admin sign in (`/` gate). No Invitation/Door/Payments/Make invitations links, no "Weddings coming up", no "Get paid" link. |
| Not-admin Google account | Same as public, Sign in replaced by **Sign out** | Same as public |
| Admin | Brand · Invitation · Order · Door · Payments · Make invitations · Admin (order and active-pill behaviour per §0/§8) | Full footer as today (Product / Pages / Admin columns), brand updated to Casuumad |
| Guest on `/invite/<token>` (incl. not-found/error) | **Brand only, not a link** + small label `Your invitation`. No Order, no Sign in, no admin links, no homepage link. | Brand + `Payment secure — no one leaves until paid.` only. No links at all. |
| Admin previewing a guest link | Guest nav above, plus a slim admin bar: `Signed in as [email] · Back to Admin · Sign out` | Guest footer |

Rationale: a guest must never be one tap from the wedding list, other weddings, or admin screens; the brand on a guest page must not become a door into the homepage. If a guest manually types `/`, they get the public gate (§9.4) — marketing and sign-in only, no wedding data — which is safe by design.

### 9.4 Homepage `/` — public / signed-out (the gate + SEO marketing)

Server-rendered marketing (crawlers and no-JS visitors see the full public page; the auth card is the only client island). Sections top to bottom — only these:

1. Public top nav (§9.3).
2. **Hero:** eyebrow `CASUUMAD · DIGITAL MEHER INVITATIONS`; H1 `One invitation. Two scans. A calmer meher day.` (existing three-line treatment); paragraph: `Every guest receives a personal photo invitation with two scans — 1 · Door to be welcomed in by name and 2 · Get paid to receive their sooryo on EVC Plus, eDahab or Jeeb. We pay every guest ourselves: the family holds the money safely until we pay them, so no one leaves until paid — and no one leaves with 2 people's money.` CTAs: `Order for your meher` (→ `/order`), `See how it works` (→ `#how-it-works`). Trust row: `Your invitation, only for you` · `Payment secure` · `No one leaves until paid`.
3. **Admin sign-in gate card** (right column on desktop beside hero copy; directly under hero copy on mobile, above the fold on a typical phone): rings mark, H2 `Admin sign in`, line `Sign in with Google to open your weddings, the door and payments. Only approved admin emails can enter.`, emerald button **`Sign in with Google`** (busy: `Opening Google…`, disabled, no double-tap), small muted line `Guests: open the personal link we sent you — you do not need to sign in.` **No password field, no email field, no "create account".** Card has a fixed minimum height so `checking` skeleton → gate → admin card (§9.5) never shifts the page (CLS, §8.7).
4. Wallet chips: EVC Plus · eDahab · Jeeb (as today).
5. **How it works** (`#how-it-works`): the two-scan section as today (door scan / get-paid scan cards, benefit copy only). Any QR artwork here is illustration only and labelled `illustration`, never a real guest scan.
6. **Guest journey:** six steps as today (link → details → door → payment details → wait 5 minutes → paid), generic wording, no real guest/wedding named.
7. **Designs** (`#designs`): the four permanent designs as **styles only** — Maroon, Ivory Gold, Blush Rose, Midnight — style name, blurb, design photo, `Order this design` (→ `/order?design=…`). No couple names, dates, venues or countdowns in text, alt text, or image file names (rename `design-1-nafisa-sultan.webp` etc. to style names, e.g. `design-maroon.webp` — C6). No "sample" word; never described as real customers or real weddings.
8. **Payment secure** section as today, with the honest system stats (`2 scans on every invitation` · `1 sooryo per guest` · `5 min from request to paid` — the 5-minute rule of §4, not an "instant payment" claim).
9. **Invitation finder band** (`#open-invitation`): `Have a link or code?` + paste-link/code input + `Find` (behaviour and errors per §1). This is the guest's way in from the homepage; it reveals nothing until a valid personal link/code is entered.
10. **FAQ** (visible text, feeds structured data §9.9 — wording must match exactly):
    - `How does a guest get their invitation?` → `Each guest receives one personal link with their name on the invitation photo. That link opens only their wedding — their door pass and their sooryo, safe in their hands.`
    - `How are guests paid their sooryo?` → `Payment secure. The family holds the money safely until we pay every guest ourselves on EVC Plus, eDahab or Jeeb. No one leaves until paid, and no one leaves with 2 people's money.`
    - `Do guests need to sign in?` → `No. Guests open their personal link — no account, no password. Only the admin signs in, with Google.`
    - `How do we order Casuumad for our meher?` → `Tap Order for your meher, choose a design or bring your own design photo, and tell us your names, hall and how many guests. We will contact you to arrange everything.`
11. CTA band: `Your meher, your guests, one personal link each.` + `Order for your meher` + `Open my invitation` (→ `#open-invitation`).
12. Public footer (§9.3).

**Must NOT appear for public/signed-out/not-admin/checking viewers, in visible text, HTML, page data, or network responses:** Weddings Coming Up section; any wedding card, detail modal, or wedding switcher; any couple's names with a date/venue (including the four permanent weddings and the hero "current wedding" + countdown); invitation counts; guest names, links, codes, scans, phone numbers; amounts, payout/payment status, money open/closed state; orders; admin links. The public homepage must not even **fetch** wedding data before admin is verified (C4/C5).

### 9.5 Homepage `/` — signed-in admin; and `/invitations`

**Admin homepage** = the exact public marketing page (same server-rendered copy — no separate "SEO version", no cloaking) **plus**:

- Gate card becomes the **admin card** (same size/position): H2 `Welcome back`, signed-in email, buttons `Admin`, `Door`, `Payments`, `Make invitations`, and `Sign out`. No sign-in prompt anywhere.
- **Weddings Coming Up** section inserted after the wallet chips (its current position): heading `Different weddings, each one its own`, wedding cards + detail modal + route + switcher exactly as today (§1 card rules), four permanent weddings exactly once beside Admin-added weddings. While weddings load (only ever after admin verification): skeleton cards (§8.3); load failure: `Could not load invitations. Please refresh.` — never an empty list pretending no weddings exist.
- Full admin nav/footer (§9.3). Hero keeps no single-wedding countdown block (removed from hero for everyone; countdowns live on the wedding cards/modal) so the hero never changes shape between states.

**`/invitations`:** admin → invitations-only page exactly as §1 (head, cards, finder, footer). Public/guest/not-admin → page head `Wedding invitations`, the gate card (`Admin sign in` + Google button, same copy as §9.4) and the small finder (`Have a link or code?`) so a guest who lands here can still paste their link — **no wedding cards, no names, no dates**. `checking` → skeleton head + gate-card skeleton, no cards, no sign-in flash. This page is never indexed (§9.9).

**`/admin`, `/door`, `/payments`:** signed-out/not-admin behaviour as §2/§4 sign-in cards, updated: return-to-page sign-in (§9.2), no "you land in Admin" copy, `checking` skeleton first (Admin gains the auth-loaded state it lacks today — C1), Casuumad branding. Signed-in admin: unchanged from §§2–4, straight in on refresh/reopen.

### 9.6 Guest invitation `/invite/<token>`, errors, not-admin

- Guest link bypasses the gate completely: no sign-in, no homepage, only their own wedding's invitation (photo + couple inset §6, Dear-name strip, scans 1 · Door / 2 · Get paid, details form, route + Google Maps, Get paid when Admin opens it, wait-5-minutes, Paid state — all unchanged). Guest nav/footer per §9.3.
- A guest token reveals **only that guest's wedding** (existing API behaviour kept); it never lists other weddings, other guests, or amounts while money is hidden. Cross-wedding door/payment rejection unchanged.
- Invalid/unknown token: minimal guest chrome, H1 `Invitation`, line `Invitation not found. Please open the personal link we sent you, or check the code and try again.` No wedding data, no admin links, no crash. Loading: existing invitation skeleton, `Loading your invitation…`.
- **Not-admin state** (any gate surface): `This email is not an admin.` + `Sign out and sign in with the admin Google account.` + `Sign out` button. The signed-in email may be shown to its owner. No wedding data, no retry loop.
- **Sign-in unavailable / check failed** (env missing, network down during verification): gate card shows `Sign-in is not available right now. Please refresh and try again.` or `Could not check sign-in. Check your connection and try again.` + `Try again` button that re-checks without a full reload. Marketing and guest links keep working; a verification failure is never rendered as "signed out" if a stored session exists, and never as admin.
- OAuth cancelled/denied at Google: back on the same page, gate card with `Google sign-in was cancelled. Tap Sign in with Google to try again.` No error page, no lost place.

### 9.7 Order page `/order` — stays public (decision + tradeoff)

**Decision: `/order` remains public and indexable.** It leaks no wedding data: it is a blank order form (design, names, hall, amount per person, number of people, 10% added, exact total, contact) whose submit creates an order only Admin can read (orders inbox already admin-only). Gating it would kill the two things the gate exists alongside: couples finding Casuumad through search, and ordering without an account. Tradeoff accepted and designed for: public submit/upload needs its existing rate limits kept (orders + design-photo upload), honest success only after the server saves (`Order received. We will contact you. Payment secure — the family holds the money, we pay the guests.`), and failure copy that never claims receipt. Public nav on `/order`; full nav if admin happens to be signed in. Form polish for SEO/accessibility: every label tied to its input (`htmlFor`/`id`), `autocomplete="name"` / `autocomplete="tel"`, `inputmode` on numeric fields, design preselect from `?design=` kept (canonical still `/order`, §9.9). If the user later wants orders admin-only, that is a one-line gate change — flag it as his choice, not a silent build decision.

### 9.8 No wedding data leak — the gate is data-deep, not just visual

Hiding sections while the data still ships is not a gate. All of these are required:

- **`GET /api/weddings` becomes admin-only** (401 signed out, 403 not admin, `Cache-Control: no-store, private`). Every caller — admin homepage, `/invitations`, Admin, Door, Payments — sends the bearer token and only calls it after `admin` state. House-wedding seeding on that endpoint then only ever runs for Admin, which is fine (Admin visits regularly; seeding stays insert-only).
- **The four permanent weddings leave the client bundle.** Today `PERMANENT_WEDDINGS` (names, venues, dates, routes) is hard-coded in a module imported by public pages, so anyone can read the wedding list in the page source even with the UI hidden (C5). Split it: seed data server-only (API route import only); client keeps pure helpers (formatting, dedupe by row id). The client-side "merge in the permanent four" fallback is removed — admin screens get the four from the gated API like every other wedding, exactly once each. Checker greps the built client chunks and the unauthenticated HTML for couple names/venues: zero hits.
- **Design image file names carry no couple names** (§9.4 item 7). Design photos themselves are marketing artwork and may show on the public page as styles; captions/alt/filenames must not turn them into a wedding listing.
- **Guest API stays token-scoped** (own wedding only, amount only when Get paid is open, `no-store`) and invite pages send `Referrer-Policy: no-referrer` so a guest token never leaks to external sites (Maps link keeps `rel="noreferrer"`). Admin APIs keep `requireAdmin` + `no-store`. No wedding/guest/payment data in any public HTML, JSON-LD, OG tags, sitemap, or error page.
- **Prefetch must not leak or pre-warm admin data:** public nav prefetches only public routes; admin route prefetch happens only in admin state; guest pages prefetch nothing admin. Browser back/forward cache must not restore admin data after sign-out (state cleared on sign-out + `no-store` on gated responses; verify in checklist).

### 9.9 SEO — public pages only, honest, Casuumad-branded

Search engines are signed-out visitors: what they index is exactly the §9.4 gate + marketing page and `/order`. That is intended — the marketing copy is the SEO content; wedding data is never SEO content.

**Site-wide:**

- `metadataBase` = the real live origin (`NEXT_PUBLIC_SITE_URL` when set, else `https://meher-invitations.vercel.app`); canonical URLs absolute from it, never pointing at a preview deployment. Title template: `%s — Casuumad` with homepage title absolute (below). `lang="en"`. One H1 per page, H2 per section, semantic `header/nav/main/section/footer/article`, descriptive link text (no "click here"), alt text on every meaningful image (designs: `Maroon meher invitation design` style-only; decorative QR illustration `alt=""` with visible `illustration` label; guest/admin photos keep couple-name alt only on gated/guest surfaces).
- **Favicon + manifest:** emerald rings-tile icon as `icon.svg` + PNG fallbacks, `apple-touch-icon` 180×180, web manifest `name: "Casuumad — Meher Invitations"`, `short_name: "Casuumad"`, `start_url: "/"`, `display: "standalone"`, `theme_color` deep emerald (`#07331d`), `background_color` white, icons 192/512 including a maskable 512. Installed/home-screen launch opens the gate (or straight into admin if signed in — session persists, §9.2).
- **OG/Twitter defaults:** `og:site_name: Casuumad`, `og:type: website`, `og:locale: en_US` (English copy; Somalia audience — do not invent a Somali locale while UI is English-only), Twitter card `summary_large_image`. **OG image:** one branded 1200×630 image (emerald/white, rings mark, `Casuumad`, line `One invitation. Two scans. A calmer meher day.`, generic design artwork — **no couple names, dates, venues, or guest scans**), with `og:image:alt`. Regenerate if the Casuumad spelling changes (§9.0).
- **Structured data (honest only):** `Organization` (name Casuumad, url, logo) + `WebSite` (name, url) on the homepage; `Service` describing meher invitation + door check-in + guest sooryo payment, `areaServed: Mogadishu, Somalia`, **no price/offers** (no fixed price is decided), **no `aggregateRating`, no reviews, no fake FAQ**; `FAQPage` only mirroring the visible §9.4 FAQ word-for-word. Nothing in structured data that is not visible on the public page.
- **`robots.txt`:** allow `/` and `/order`; disallow `/admin`, `/door`, `/payments`, `/invitations`, `/invite/`, `/api/`; declare the sitemap URL. (Robots is guidance, not security — §9.8 is the security.)
- **`sitemap.xml`:** public URLs only — `/` and `/order` — with `lastModified`. No wedding, guest, admin, or design-query URLs (`/order?design=…` canonicalises to `/order`).
- No keyword stuffing, no hidden text, no doorway pages, no `keywords` meta reliance. Copy targets what couples search in English (Somali meher invitation, wedding invitation Mogadishu, guest sooryo payment, door check-in) inside natural benefit sentences.

**Per route:**

| Route | Index? | Title | Description (unique, benefit copy, no wedding data) |
|---|---|---|---|
| `/` | Yes, canonical `/` | `Casuumad — Somali Meher Wedding Invitations \| Door Check-In & Guest Sooryo` | `Casuumad gives every meher guest a personal invitation with two scans: welcomed by name at the door, and paid their sooryo secure. No one leaves until paid.` |
| `/order` | Yes, canonical `/order` | `Order a Meher Invitation — Casuumad` | `Order Casuumad for your meher: choose a design or bring your own photo. Guests are welcomed by name and paid their sooryo secure — no one leaves until paid.` |
| `/invitations` | `noindex, nofollow` | `Invitations — Casuumad` | Generic only; never names/dates. |
| `/admin` · `/door` · `/payments` | `noindex, nofollow` | `Admin — Casuumad` · `Door Check-In — Casuumad` · `Payments — Casuumad` | Generic admin lines; no data. |
| `/invite/<token>` | `noindex, nofollow` + `X-Robots-Tag: noindex` header | `Your Meher Invitation — Casuumad` | `Your personal meher invitation: your door pass and your sooryo, safe in your hands. Payment secure — no one leaves until paid.` OG title/description/image generic Casuumad (WhatsApp/social preview must never show guest name, couple, date, venue, or amount). |
| Error / not-found | `noindex` | `Something Went Wrong — Casuumad` | Benefit line kept; links: Try again, Back home (gate). Guest-context errors use guest chrome (§9.6). |

**Speed / no CLS (SEO and §8 together):** public homepage and `/order` server-render their marketing/form shell so first paint is real content, not a spinner; auth island hydrates without moving layout (reserved gate-card height, reserved nav width). Hero/gate imagery sized with reserved aspect ratio; only the single hero visual is priority-loaded, design photos below the fold lazy-load and are served resized for their display box (today's four design files are ~700–800 KB each — full-size in small cards is not acceptable on the public page). Fonts keep `display: swap`. Countdown/timer ticks re-render digits only (§8.7). Targets on a mid phone: LCP under 2.5s, CLS under 0.1, INP under 200ms — targets for the checker to measure, never marketing claims on the page.

### 9.10 Loading and error states (summary — exact surfaces)

- `checking`/`verifying` anywhere: marketing (homepage) or page head (admin pages) + skeleton in final shape + `Checking sign-in…` where a card will land. Never sign-in card, never data, never `0`/empty states (§7 rules), never admin nav.
- Admin verified, weddings loading: skeleton wedding cards; failure: plain error + refresh path, list never faked empty.
- Gate sign-in tap: `Opening Google…` busy, disabled. Cancelled/failed: §9.6 lines, stay on page.
- Session ends mid-work: §9.2 silent refresh+retry once, then the plain sign-in-ended line with work preserved.
- Public page with JavaScript off / crawler: full marketing, gate card explains sign-in needs the button, finder/order still reachable as links/forms where possible; no wedding data (there is none to show).

### 9.11 Contradictions found in current code (developer must fix, checker must verify)

- **C1 — Admin flashes sign-in on every refresh.** `src/app/admin/page.tsx` has no auth-loaded state (`session` starts `null`, `if (!session)` renders the sign-in card) while Door/Payments have `authLoaded`. Directly causes "he has to sign in again" feeling. Fix per §9.2/§9.10.
- **C2 — A new Supabase browser client on every call.** `browserClient()` in `src/lib/supabase.ts` calls `createClient` fresh each time (auth check, sign-in, sign-out, per page), with no explicit persist/refresh options. Multiple auth clients compete over the same stored session/refresh, and listeners/sign-out act on different instances than the page's session. Fix: one singleton, explicit options, one root auth provider (§9.2). Keep the existing storage key.
- **C3 — Door/Payments sign-in lands in Admin.** Both hard-code `redirectTo: …/admin` and copy telling Admin to tap back. Fix: return to starting page (§9.2) + Supabase allowlist launch check.
- **C4 — Public wedding list API.** `GET /api/weddings` needs no sign-in and returns every wedding (names, dates, venues, GPS, route, couple photo, money state, invitation counts); homepage, `/invitations`, Admin, Door, Payments all call it without a token. Fix per §9.8 (admin-only + bearer everywhere). Note Admin/Door/Payments currently fetch it tokenless even when signed in — they must send the token or the gate breaks them.
- **C5 — Permanent weddings hard-coded in the client bundle** (`PERMANENT_WEDDINGS` in `src/lib/wedding-shared.ts`, imported by public components; `useWeddings` merges them in even if the API fails). Hiding UI alone would still publish the list. Fix per §9.8 (server-only seed, no client merge fallback, Admin fallback list removed).
- **C6 — Design file names contain couple names** (`public/designs/design-1-nafisa-sultan.webp`, etc.) and homepage hero shows the next real wedding's names/date/venue/countdown to everyone. Fix per §9.4 (style-only designs, renamed files, no hero wedding block).
- **C7 — Global nav/footer expose everything to guests.** Root layout renders full TopNav (Invitation/Order/Door/Payments/Make invitations/Admin) and full footer on guest invite pages too. Fix per §9.3 (state/route-aware chrome).
- **C8 — SEO is title+description only.** Root metadata has no `metadataBase`, canonical, OG/Twitter, robots, or icons; no `robots.txt`, sitemap, manifest, or favicon in `public/`/app; `/invite/<token>`, `/admin`, `/order` have no route metadata (invite links preview/index with generic site title and no `noindex`); order form labels are not tied to inputs. Fix per §9.9.
- **C9 — Brand name scattered.** "Meher & Wedding" is hard-coded in layout metadata, TopNav, Footer, error page, homepage arch text, and door/payments/invitations layout titles. Fix per §9.0 (one `SITE_NAME` constant = Casuumad, spelling pending).
- **C10 — Session use is page-local and stale-prone.** Each admin page keeps its own session copy; API helpers read whatever token that page captured, so a background refresh can leave a page sending an expired token (Payments mitigates with a ref; Admin/Door do not consistently). Fix: shared auth state + fresh-token API helper + 401 refresh-retry-once (§9.2).

### 9.12 Acceptance checklist — addendum (Agency 3 checker; continues §8 numbering)

**Brand**
61. [ ] Site name is **Casuumad** in nav logo, footer, every page title, metadata/OG/Twitter, structured data, manifest, error pages, invitation strip text; old name "Meher & Wedding" appears nowhere user-visible; name comes from one constant (change it in one place, rebuild, whole site follows). Spelling-pending note recorded for launch (item 89).

**Persistent sign-in**
62. [ ] Sign in once with Google, then refresh `/`, `/admin`, `/door`, `/payments`, `/invitations` in turn: straight in every time, correct wedding still selected, **no sign-in card flash**, no Google prompt.
63. [ ] Close browser fully, reopen later (and from home-screen icon if installed): still signed in, straight into Admin.
64. [ ] Leave Admin/Door/Payments open past a token lifetime (or force expiry): actions keep working via silent refresh; a forced 401 retries once invisibly; only a truly ended session shows the plain sign-in-ended line with form/list preserved.
65. [ ] Sign in starting from Door returns to Door; from Payments to Payments; from homepage gate to homepage admin view; from Make invitations to Admin make-invitations. No "land in Admin, tap back" copy anywhere.
66. [ ] Sign out from homepage/Admin/Door/Payments: lands on public gate; refresh, Back button, and direct `/admin` `/door` `/payments` `/invitations` visits all stay signed out with no admin data shown; second open tab also signs out.
67. [ ] Non-admin Google account: sees gate + `This email is not an admin.` + Sign out path; never wedding data; signing out and in with the admin account works.
68. [ ] Cancel Google sign-in: back on same page with the cancelled line; sign-in unavailable/offline verification: plain error + Try again, marketing/guest links still work, never falsely "signed out" or falsely admin.

**Homepage gate**
69. [ ] Signed out, `/` shows exactly §9.4: public nav, hero, admin gate card (Google button, **no password/email field**), wallets, how-it-works, journey, four design styles, payment-secure, finder, FAQ, CTA, public footer.
70. [ ] Signed out, `/` shows none of: wedding list/cards/modal/switcher, couple names with date/venue, countdown, invitation counts, guest data, amounts/money state, admin links — in the page, in view-source HTML, and in network responses (no weddings request fires before admin verification).
71. [ ] Signed-in admin, `/` shows admin card (email, Admin/Door/Payments/Make invitations, Sign out) + Weddings Coming Up with all weddings (permanent four exactly once) + full nav/footer; marketing copy identical to public page.
72. [ ] `checking` state (slow network/throttled): marketing + skeleton gate card only — no sign-in flash, no wedding flash, no layout jump when state resolves (360px + desktop).

**Guest + invitations + order**
73. [ ] Guest invite link (signed out): opens only that guest's invitation, brand-only non-link nav, link-free footer, no homepage/weddings/admin/order/sign-in anywhere; full guest flow unchanged (details once, scans, route/Maps, Get paid hidden until opened, wait 5 minutes, Paid).
74. [ ] Bad/unknown invite token: guest-chrome not-found line, no data, no admin links. Admin opening a guest link sees the slim admin preview bar; guest never does.
75. [ ] `/invitations` signed out: gate card + finder only, zero wedding cards/names/dates. Signed-in admin: invitations-only page as §1. Finder from homepage and `/invitations` opens a valid guest link; bad input errors inline.
76. [ ] `/order` public: form, exact total with 10%, design preselect, GPS/typed location, design-photo upload, honest success/failure; order appears in Admin inbox; no wedding data anywhere on the page; rate limits still answer abuse.

**Data-leak proof**
77. [ ] `curl` signed-out: `GET /api/weddings` → 401 with no wedding fields; non-admin token → 403; admin token → full list. Admin/Door/Payments/homepage/invitations all send the token and still load weddings signed in.
78. [ ] Built client JS + unauthenticated HTML grepped for permanent couple names/venues: zero hits; design image URLs/alt contain style names only.
79. [ ] Invite page response: `noindex` header/meta, `Referrer-Policy: no-referrer`, generic OG (share the link in WhatsApp: preview shows Casuumad generic title/image, no guest/couple/date/venue/amount).

**SEO**
80. [ ] `/` and `/order` server-rendered HTML contains H1, marketing/form copy, unique title+description per §9.9 table, absolute canonical on the real live domain, OG/Twitter tags with 1200×630 branded image + alt, `og:site_name` Casuumad.
81. [ ] `/robots.txt` allows `/` + `/order`, disallows admin/door/payments/invitations/invite/api, names sitemap; `/sitemap.xml` lists only `/` and `/order`; `/order?design=maroon` canonicalises to `/order`.
82. [ ] `/admin` `/door` `/payments` `/invitations` `/invite/<token>` all carry `noindex, nofollow` (meta and/or header) and Casuumad titles with no wedding/guest data.
83. [ ] Structured data validates (Rich Results Test / schema validator): Organization + WebSite + Service + FAQPage matching visible FAQ exactly; no ratings, reviews, prices, or invisible claims anywhere.
84. [ ] Favicon shows in browser tab; manifest valid (Casuumad name/short name, emerald theme, standalone, 192/512 + maskable icons); add-to-home-screen opens gate/admin correctly.
85. [ ] Semantics/a11y: one H1 per page, landmark regions, every image alt correct (style-only on public designs), order labels tied to inputs with autocomplete/inputmode, visible focus rings, 44px targets, no horizontal scroll at 360px, `prefers-reduced-motion` respected (§8).
86. [ ] Performance (mobile, throttled): LCP < 2.5s, CLS < 0.1, INP < 200ms on `/` and `/order`; design images lazy + resized below fold; auth resolving causes no layout shift; ticking countdown/timers move digits only.

**Regression**
87. [ ] Whole existing system still passes §§5–8 checklists as amended by §9.1: multi-wedding separation, cross-wedding rejection, invitations survive refresh with honest counts, couple inset, WhatsApp photo+link, door states, payments 5-minute timers/Mark paid, Get paid open/close, benefit copy only, no "sample", English only, white/deep emerald, §8 smoothness.
88. [ ] No shared/site password, email+password form, or "create account" anywhere; Google sign-in is the only admin entry; guests never asked to sign in.

**Launch readiness (checker owns this list before calling it live/launchable)**
89. [ ] **Casuumad spelling confirmed by user** (or launch explicitly proceeds on pending spelling with the one-constant change ready); if spelling changes, OG image/favicon/manifest/titles regenerated and rechecked.
90. [ ] Supabase Auth redirect allowlist contains every return URL used (home, admin, door, payments, invitations on the live domain); Google OAuth app status checked (Testing vs published) and admin test-user access confirmed so Admin can always sign in.
91. [ ] Production env verified without exposing values: admin allowlist set, site URL/canonical domain decided (vercel.app vs custom Casuumad domain), Supabase keys present; canonical/OG/sitemap all on the chosen domain, preview deployments not canonical.
92. [ ] Live end-to-end on a real phone: sign in once → refresh/reopen persistence → make invitations → WhatsApp photo+link → guest opens link (guest chrome) → door check-in → Get paid request → Payments Mark paid → guest sees Paid → sign out truly ends it.
93. [ ] Search launch: sitemap submitted in Google Search Console (user's account), `/` and `/order` indexable in URL Inspection, private routes excluded; OG preview checked in WhatsApp + a social debugger; favicon/manifest checked installed.
94. [ ] Security/privacy sweep: signed-out curl of every API route returns no wedding/guest/payment data; security headers present without breaking Google sign-in; no tokens in URLs after OAuth return, logs, or page source; rate limits on order/upload/finder verified.
95. [ ] Checker report separates **built**, **verified live**, and **still pending** (spelling, domain, Search Console, OAuth publishing) — nothing called launch-ready while a launch item above is untested.

---

## 10. Casuumad SEO + AEO/GEO lift: canonical domain, public content pages, AI-search readiness (1 Jan 2027)

**Goal:** lift public discoverability from roughly 7/10 (§9: gated homepage + `/order` indexable, honest metadata/structured data) to roughly 8.5/10 by (a) moving every canonical/share/QR URL to **https://casuumad.com**, (b) adding three real public content pages that answer what couples actually search, and (c) making the public pages easy for Google, Bing, and AI answer engines (ChatGPT, Perplexity, Claude, Google AI) to read and cite. This is a readiness spec, not a ranking promise: the remaining gap to 10/10 is earned over time (real reviews, real links, a verified Google Business Profile, Search Console history) and must never be faked.

**What §10 supersedes in §9:** §9.0/§9.9 "live domain stays `https://meher-invitations.vercel.app` until the user chooses a Casuumad domain" — the domain is now chosen: **casuumad.com**. Everything else in §9 stands unchanged: homepage gate, guest privacy, data-deep gate (§9.8), benefit copy, no "sample", English only, white + deep emerald (`--green-deep: #07331d`), top nav only. Casuumad spelling is still the one `SITE_NAME` constant in `src/lib/brand.ts` (§9.0); if spelling changes, the domain decision must be re-confirmed before any flip below.

### 10.1 Canonical domain: casuumad.com everywhere — phased so live access never breaks

**DNS for casuumad.com is not yet verified.** Therefore the move is built now but **activated in two phases**. Nothing in Phase A may break today's live access on `meher-invitations.vercel.app`, today's guest links, or Admin sign-in.

**Phase A — build (safe today, redirect OFF):**

- One canonical-origin source in `src/lib/brand.ts`, beside `SITE_NAME`: the target canonical origin `https://casuumad.com`, resolved through the existing `siteOrigin()` / `NEXT_PUBLIC_SITE_URL` mechanism. `LIVE_ORIGIN` (vercel.app) remains only as the pre-flip fallback. No other file hard-codes either host.
- Every URL the site *publishes* is built from that one source, never from `window.location.origin`:
  - metadata: `metadataBase`, canonical, Open Graph/Twitter `url` and image URLs, manifest `start_url`/`scope` if absolute;
  - structured data `@id`/`url`/`logo`, `robots.txt` sitemap line, every `sitemap.xml` entry, `/llms.txt` links (§10.6);
  - **invite links everywhere**: Admin "Invitations made" copy-link, WhatsApp text and WhatsApp photo+link caption, guest-page share, CSV export if it carries links, and the invitation finder result — all `https://casuumad.com/invite/<token>` in the flipped state;
  - **both QR scans** (1 · Door = invite URL, 2 · Get paid = invite URL + `#get-paid`) in Admin and on the guest page, including the downloadable invitation photo strip. A QR printed/shared after the flip must never encode a vercel.app URL.
  - Today's `window.location.origin` invite builders (`src/app/admin/page.tsx`, `src/app/invite/[token]/page.tsx`) are the exact spots to replace with one shared `inviteUrl(token)` helper from the brand module.
- Two deliberate exceptions, because they are functional, not canonical: (1) Google OAuth `redirectTo` stays on the **current** origin (both origins in the Supabase allowlist, §10.2) so sign-in works before, during, and after the flip; (2) API calls stay relative. The invitation finder must accept a pasted link on **either** host (and a bare code) and extract only the token — old WhatsApp messages keep working forever.
- Env gate for the host redirect, default **off**: e.g. server env `CANONICAL_HOST_REDIRECT` (absent/`0` = no redirect; `307` = trial; `308` = permanent). It lives in server config/middleware, is documented in `.env.example` with no real values, and flipping it requires a redeploy — that is the rollback lever.
- While Phase A is live, production `NEXT_PUBLIC_SITE_URL` still points at the working vercel.app origin, so canonical tags never point at a domain that does not resolve yet. Pointing canonicals/share links at an unverified domain early is a launch blocker, not a shortcut.

**Phase B — flip (only after every preflight in §10.2 passes):**

1. Set production `NEXT_PUBLIC_SITE_URL=https://casuumad.com` and redeploy. From this deploy, canonical/OG/sitemap/robots/llms/invite/share/QR URLs are casuumad.com everywhere.
2. Enable `CANONICAL_HOST_REDIRECT=307` (temporary): requests to the exact production host `meher-invitations.vercel.app` redirect to the same path + query on `https://casuumad.com`. Trial for at least 48 hours of real use (Admin sign-in, guest link, door scan, Get paid scan, WhatsApp share) before step 3.
3. Then set `CANONICAL_HOST_REDIRECT=308` (permanent) so search engines consolidate on casuumad.com. 308 is hard for browsers to un-cache, which is exactly why it comes last; rollback before step 3 is "env off + redeploy", after step 3 rollback is still possible server-side but returning browsers may keep the cached redirect — checker must record which state is live.
4. `www.casuumad.com` → `https://casuumad.com` permanent redirect (Vercel domain settings), apex is canonical. No page, share link, or QR ever uses `www`.
5. Redirect rules, exact: production vercel.app host only — **never** preview deployments (`*-git-*.vercel.app`), never localhost, never the Supabase host. Path and query preserved byte-for-byte, including `/invite/<token>`; the `#get-paid` fragment is client-side, so the checker verifies a vercel.app Get-paid QR still lands on the Get paid section after redirect. Redirect responses carry no token logging beyond normal platform logs; tokens never appear in analytics, error reports, or page copy (§9.8 stands).
6. Old links are never "fixed" by editing data: tokens do not change, guest rows do not change, already-shared vercel.app links and already-printed QRs keep working through the redirect indefinitely. Do not remove the vercel.app domain from the Vercel project after the flip.

**Known consequence to tell Admin plainly:** browser sign-in is stored per origin, so Admin signs in with Google **once** again on casuumad.com after the flip, then stays signed in there (§9.2). The site must not promise the session "moves". Guest links need no sign-in and are unaffected.

### 10.2 Domain preflight (all must pass before Phase B; owner noted)

1. casuumad.com added to the Vercel project; DNS records exactly as Vercel instructs at the registrar; apex + `www` both resolve; HTTPS certificate issued, no browser warning on phone + desktop. *(User owns registrar/DNS; developer verifies.)*
2. `https://casuumad.com/` serves the public gate, `/order` loads, a test guest link opens guest chrome, `/robots.txt` and `/sitemap.xml` answer 200 — checked **before** canonicals flip, by visiting the domain directly.
3. Supabase Auth redirect allowlist contains both origins' return URLs (home, `/admin`, `/door`, `/payments`, `/invitations` on casuumad.com **and** vercel.app during transition); Google sign-in tested end-to-end on casuumad.com with the admin account.
4. Production env checked without exposing values: `NEXT_PUBLIC_SITE_URL`, redirect flag, admin allowlist, Supabase keys. Preview deployments must not emit casuumad.com canonicals as if they were production content (canonical still points to casuumad.com — that is correct and prevents preview indexing — but previews themselves stay `noindex`/unshared).
5. Casuumad spelling re-confirmed by the user at flip time (§9.12 item 89); if it changes, stop — domain, OG image, manifest, and titles change together.

### 10.3 Three new public content pages (indexable, gate preserved)

Exactly three new routes. All three are **public marketing**: server-rendered/static, same content for signed-out, not-admin, crawler, and signed-in admin (chrome differs per §9.3, copy does not — no cloaking), **no wedding/guest/order data fetched or rendered**, no admin links for public viewers, guest pages link to none of them. Each page: white background, deep-emerald headings/CTAs, existing type scale and card styles (§8.5), one H1, breadcrumb `Home › <page>`, a direct-answer opening paragraph (the AEO pattern, §10.5), visible FAQ, contact band (§10.7), and one primary CTA `Order for your meher` → `/order`. Target 600–900 words of real, unique copy each — no keyword stuffing, no doorway duplicates of the homepage, no prices, no ratings/reviews/customer counts, no couple names/dates/venues, design styles only, QR artwork labelled `illustration`.

#### Page 1 — `/somali-meher-invitations` (pillar page)

- **Search intent:** "Somali meher invitation", "meher invitation Mogadishu", "digital wedding invitation Somalia", "online meher invitation".
- **H1:** `Somali Meher Invitations in Mogadishu`
- **Opening direct answer (verbatim intent, developer may polish grammar only):** "Casuumad makes personal digital meher invitations in Mogadishu, Somalia. Every guest receives one private link with their name on the invitation photo and two scans: 1 · Door, to be welcomed in by name, and 2 · Get paid, to receive their sooryo. Payment secure — no one leaves until paid."
- **H2 outline:** `One invitation, two scans` (door scan / get-paid scan cards, benefit copy) · `How ordering works` (choose a design or bring your own design photo → tell us names, hall, guest count → we contact you → each guest gets their own link; link to `/order`) · `Welcomed by name at the door` (personal link, checked in by name, no paper lists; link to Page 2) · `Sooryo paid secure` (family holds the money, we pay guests ourselves on EVC Plus/eDahab/Jeeb; link to Page 3) · `Designs for your meher` (four style names only; link to Page 2 designs anchor or `/meher-invitation-designs`) · `Questions couples ask` (FAQ, §10.5) · contact band + CTA.
- **Must not:** name any couple/wedding, claim a price or "from" price, claim nationwide coverage, claim instant/automatic payment.

#### Page 2 — `/meher-invitation-designs`

- **Search intent:** "meher invitation design", "Somali wedding invitation card design", "meher invitation photo".
- **H1:** `Meher Invitation Designs`
- **Opening direct answer:** "Choose a Casuumad meher invitation design — Maroon, Ivory Gold, Blush Rose or Midnight — or bring your own design photo. We add each guest's name and the two scans, Door and Get paid, so every invitation is personal to one guest."
- **H2 outline:** `Four designs, ready for your meher` (the four style cards as on the homepage: style name, one-line blurb, design photo with style-only alt `Maroon meher invitation design`, `Order this design` → `/order?design=<key>`) · `Bring your own design photo` (upload on the order form; we add the bottom strip with guest name + two scans) · `Your guest's name on every invitation` (name on the photo; guest photo/phone never on the photo) · `Two scans on every design` (Door + Get paid, `illustration` label on any QR artwork; link to `/somali-meher-invitations`) · FAQ (subset, §10.5) · contact band + CTA.
- Design photos are marketing styles only — captions/alt/filenames carry style names, never couple names (§9.4 item 7 stands).

#### Page 3 — `/guest-sooryo-payment`

- **Search intent:** "sooryo payment", "how are meher guests paid", "EVC Plus wedding guest payment", "meher door check-in".
- **H1:** `Guest Sooryo Payment, Secure`
- **Opening direct answer:** "With Casuumad, meher guests receive their sooryo on EVC Plus, eDahab or Jeeb. The family holds the money safely until we pay every guest ourselves. Payment secure — no one leaves until paid, and no one leaves with 2 people's money."
- **H2 outline:** `How a guest gets paid` (open personal link → when we open Get paid at the wedding, submit phone, holder name, wallet → `wait 5 minutes to get paid` → paid in full; details entered once, then kept safe) · `EVC Plus, eDahab or Jeeb — guest's choice` (wallet chips as homepage) · `One sooryo per guest` (personal link opens only their wedding; fair for everyone) · `Welcomed by name first` (door scan before payment; link to `/somali-meher-invitations`) · `What guests need` (their personal link and a phone — no account, no password, no app claim) · FAQ (subset, §10.5) · contact band + CTA.
- **Must not:** say "payment locked", "instant", "automatic", or name any amount/percentage. The 5-minute line is the existing wait rule (§4), worded exactly as on the guest page.

### 10.4 Internal linking, navigation, footer

- **Top nav (public/signed-out/not-admin):** Brand · `Invitations` (`/somali-meher-invitations`) · `Designs` (`/meher-invitation-designs`) · `Order` (`/order`) · `Sign in` pill. At 360px the links wrap to a second row inside the sticky top nav (still top nav only, no bottom bar, no hamburger hiding the Order CTA); every target ≥44px, no horizontal scroll, no link hidden behind scroll. `checking` skeleton reserves the same width/height so nothing jumps (§8.7). Active state matches §8 pill behaviour. Admin nav is unchanged (§9.3) — admin reaches the new pages via footer/in-content links; guest nav/footer unchanged (brand only, no links).
- **Footer (public):** Product column becomes: `Somali meher invitations` · `Meher invitation designs` · `Guest sooryo payment` · `How it works` (`/#how-it-works`) · `Order for your meher`; Admin column keeps `Admin sign in`. Footer tagline and `© <year> Casuumad · Mogadishu, Somalia` unchanged. Admin footer gains the same three Product links; guest footer unchanged.
- **In-content links (descriptive anchors, never "click here"):** homepage hero secondary path and Designs/Payment-secure sections link to Pages 1–3 with anchors like `Somali meher invitations in Mogadishu`, `See meher invitation designs`, `How guest sooryo payment works`; each new page links to the other two and to `/order` at least once in body copy (matrix in §10.3); `/order` links back to Page 1 (`How Casuumad meher invitations work`) above the form. Breadcrumbs on Pages 1–3 link `Home` → `/`. No public page links to `/admin`, `/door`, `/payments`, `/invitations`, or any `/invite/<token>`; no `rel="nofollow"` on internal public links.
- URL rules: lowercase slugs as written, no trailing slash (except root `/`), no query-string variants indexed (`/order?design=…` canonicalises to `/order`, §9.9); old/unknown paths return a real 404 with the branded not-found page linking Home + Order.

### 10.5 AEO: direct-answer FAQ (questions locals actually ask Google AI / ChatGPT)

Every FAQ answer starts with a one-to-two-sentence direct answer a person (or an AI) can lift whole, then one supporting sentence. Visible text and `FAQPage` structured data match word-for-word (§9.9 rule). Homepage keeps its four §9.4 questions; Pages 1–3 carry the questions below (a question may repeat across pages only with identical wording/answer). English only.

- `Where can I get a Somali meher invitation in Mogadishu?` → "Casuumad makes personal digital meher invitations in Mogadishu, Somalia. Order on casuumad.com, choose a design or bring your own photo, and every guest receives their own link with two scans: Door and Get paid."
- `How much does a Casuumad meher invitation cost?` → "The exact total is shown on the order form before you submit, based on your guest count and the sooryo amount you choose per guest. We contact you to arrange everything — no hidden amount is added later by surprise." *(No invented price, no percentage in marketing copy; the form maths is the source of truth.)*
- `How are meher guests paid their sooryo?` → §9.4 answer, unchanged.
- `Can guests receive sooryo on EVC Plus?` → "Yes. Guests choose EVC Plus, eDahab or Jeeb and submit their phone and holder name from their personal invitation. The family holds the money safely until we pay every guest ourselves — no one leaves until paid."
- `How does door check-in work at a meher?` → "Each guest's invitation carries scan 1 · Door. It is checked at the hall door and the guest is welcomed in by name — no paper lists, and the invitation opens only that guest's wedding."
- `Do guests need an account or password?` → "No. Guests open the personal link we sent them — no account, no password. Only the admin signs in, with Google."
- `Can I use my own meher invitation design photo?` → "Yes. Bring your own design photo on the order form, or choose Maroon, Ivory Gold, Blush Rose or Midnight. We add each guest's name and the two scans, Door and Get paid."
- `What if a guest loses their invitation link?` → "Ask the couple or the admin to resend that guest's personal link. The same link holds their door pass and their sooryo, safe in their hands."
- `Is Casuumad available outside Mogadishu?` → "Casuumad is based in Mogadishu, Somalia. Tell us your hall and guest count on the order form and we will contact you to arrange everything." *(No coverage promise beyond what is known.)*
- `How do we order Casuumad for our meher?` → §9.4 answer, unchanged.

No FAQ may claim ratings, review counts, customer/wedding counts, prices, opening hours, or a phone number that has not been provided (§10.7).

### 10.6 GEO: llms.txt and AI-crawler access (public pages only)

- **`/llms.txt` — yes.** Plain text (`text/plain; charset=utf-8`), generated from the same brand/content constants as the pages (never a hand-maintained copy that drifts), canonical casuumad.com URLs after the flip. Contents, in order: `# Casuumad`; one-paragraph summary (what it is, Mogadishu, Somalia, two scans, payment-secure benefit lines); `## Public pages` linking exactly the five indexable URLs (`/`, `/order`, `/somali-meher-invitations`, `/meher-invitation-designs`, `/guest-sooryo-payment`) with one-line descriptions; `## Key facts` (personal link per guest, door check-in by name, sooryo on EVC Plus/eDahab/Jeeb, family holds the money and we pay guests ourselves, no one leaves until paid, guests need no account, order path); `## Contact` only per §10.7; a closing line that guest invitation links and admin pages are private and not for citation. No prices, ratings, customer counts, couple/wedding data, or token URLs — ever.
- **`/llms-full.txt` — yes, only if generated from the same copy source** as Pages 1–3 + homepage FAQ (full public copy in Markdown, same five URLs, same honesty rules). If the developer cannot generate it from shared constants, omit it rather than ship a stale duplicate; checker records which choice was made. **`/ai.txt` — no:** it is not an adopted standard for this; do not invent files. AI access is expressed through `robots.txt` + llms.txt + clean server-rendered HTML.
- **`robots.txt` AI crawlers:** explicit groups for `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, and `Google-Extended`, each repeating the same rules as `*`: allow `/`, `/order`, the three new pages, `/llms.txt` (and `/llms-full.txt` if shipped); disallow `/admin`, `/door`, `/payments`, `/invitations`, `/invite/`, `/api/`. Each named group must repeat the disallows — a named group with only `Allow: /` would silently drop the private-path protection for that crawler. Wildcard group updated to allow the three new pages too. Sitemap line on the canonical origin. Notes for the developer: `Google-Extended` governs Gemini training/grounding use, not Google Search ranking; `ChatGPT-User` is user-triggered fetching; allowing these bots is a deliberate discoverability choice for public marketing only — the §9.8 data-deep gate, not robots, is what protects wedding/guest data, and no AI crawler ever receives wedding data because public pages contain none.
- AI-readability basics on all five public pages: server-rendered HTML with the direct-answer paragraph and FAQ in the initial HTML (no JS required to read them), semantic headings in order, descriptive link text, `lang="en"`, no text baked only into images.

### 10.7 Contact + NAP consistency (no phone number provided — never invent one)

- **One contact source:** `CONTACT_PHONE` in `src/lib/brand.ts` (env override `NEXT_PUBLIC_CONTACT_PHONE`), default **empty**. It is a one-line fill-in for the user: when he provides the number, that single value drives the visible contact section, `tel:` link, WhatsApp `wa.me` link (digits only), JSON-LD `contactPoint.telephone` (E.164, e.g. `+252…`), `/llms.txt`, footer, and the Google/Bing listings (§10.10). Developer validates format and renders nothing phone-like when empty or invalid. **No placeholder, example, or guessed number may ever render** — no `06x xxx xxxx`, no support@ address, no WhatsApp button pointing nowhere.
- **Visible contact section, ready now:** a contact band on the homepage (above footer), Pages 1–3, and `/order` (below the form): H2 `Talk to Casuumad` / line `Ordering for your meher? Tell us your names, hall and how many guests — we will contact you to arrange everything.` + CTA `Order for your meher`. While `CONTACT_PHONE` is empty that is the whole band (honest, useful, no fake number). Once set, the same band additionally shows `Call or WhatsApp: <number>` with tap-to-call and WhatsApp buttons (≥44px), and the footer gains the same number. Guest pages show no contact band and no number (§9.3 stands).
- **NAP (name/address/phone) consistency:** Name = `Casuumad` exactly everywhere (site, schema, llms.txt, Google Business Profile, Bing Places). Address = city-level only, `Mogadishu, Somalia`, until the user provides a real address — no invented street, district pin, postcode, geo coordinates, or opening hours anywhere, including schema and listings. Phone = the single `CONTACT_PHONE` value once provided, identical format on site and listings. Website = `https://casuumad.com` once flipped.
- **Local structured data:** homepage `@graph` extends §9.9: `Organization` (`@id https://casuumad.com/#organization`, name, url, logo) with `areaServed` Mogadishu + Somalia and `address` locality `Mogadishu`, country `SO` only; `LocalBusiness` (or `ProfessionalService`) entity sharing that identity **only** with fields that are true and provided — if a validator demands a street address/hours we do not have, keep `Organization` + `Service` and drop `LocalBusiness` rather than invent data. `Service` keeps `areaServed: Mogadishu, Somalia`, no offers/price. `contactPoint` appears only when `CONTACT_PHONE` is set (`contactType: customer service`, `areaServed: SO`, `availableLanguage: English` — do not claim other support languages). `sameAs` only for real profiles the user provides; none are claimed today. Still forbidden: `aggregateRating`, reviews, prices, fake FAQ, invisible claims.

### 10.8 Per-page metadata + structured data (five public pages)

All titles through the `%s — Casuumad` template except homepage absolute (§9.9). Every public page: self-canonical absolute on casuumad.com (post-flip), unique description, OG/Twitter `summary_large_image` with the branded 1200×630 generic image + alt (page-specific OG image allowed only if generated from the same brand artwork — no couple names/dates/venues/guest scans), `og:site_name: Casuumad`, `og:locale: en_US`, robots `index, follow, max-image-preview:large`. No `hreflang` (English only; no fake Somali version), no `keywords` meta.

| Route | Title | Description | Structured data |
|---|---|---|---|
| `/` | §9.9 title, unchanged | §9.9, unchanged | Organization + LocalBusiness-if-valid + WebSite + Service + FAQPage (§10.7) |
| `/order` | §9.9, unchanged | §9.9, unchanged | WebPage + BreadcrumbList; no offer/price |
| `/somali-meher-invitations` | `Somali Meher Invitations in Mogadishu — Casuumad` | `Personal Somali meher invitations in Mogadishu: every guest welcomed by name at the door and paid their sooryo secure. No one leaves until paid. Order for your meher.` | WebPage + BreadcrumbList + Service (provider → Organization) + FAQPage (visible FAQ) |
| `/meher-invitation-designs` | `Meher Invitation Designs — Casuumad` | `Maroon, Ivory Gold, Blush Rose and Midnight meher invitation designs — or bring your own photo. Each guest's name and two scans, Door and Get paid, on every invitation.` | WebPage + BreadcrumbList + ItemList of the four design styles (names only, no offers/prices) + FAQPage |
| `/guest-sooryo-payment` | `Guest Sooryo Payment — Casuumad` | `Meher guests receive sooryo on EVC Plus, eDahab or Jeeb. The family holds the money safely until we pay every guest ourselves. No one leaves until paid.` | WebPage + BreadcrumbList + Service + FAQPage |

Private routes keep §9.9 exactly (`noindex, nofollow` + headers; invite OG generic). Sitemap lists exactly the five public URLs with honest `lastModified` (content-change date, not a fresh timestamp on every deploy — today's `new Date()` sitemap behaviour is corrected as part of this section). No `HowTo` schema (deprecated, no benefit), no step markup that is not visible.

### 10.9 Responsiveness + performance (measured baseline, before/after proof)

**Baseline (live, 1 Jan 2027, before §10):** homepage TTFB 0.35–0.46s, total 0.45–0.56s, HTML 76 KB; `/door` slowest at 0.75s total. The checker re-measures with the same method before and after and reports both — "feels faster" is not a result.

- **Nav one row (amends §10.4):** the top nav is a single row at every width. Mobile (≤860px): brand tile + `Casuumad` (sub-line hidden), then `Order` + `Sign in` pill only — `Invitations`/`Designs` join the row on wider screens; on mobile those pages are reached via footer, homepage sections, and breadcrumbs. No wrapping to a second row, no hamburger, no horizontally scrolling link strip hiding Order/Sign in. Guest/admin nav behaviour otherwise per §9.3; admin links row must also stay one row without page overflow.
- **No horizontal overflow at 360px and 390px** (and 768/1280): `document.documentElement.scrollWidth <= innerWidth` on all five public pages + guest invite + admin surfaces; long words/URLs wrap; tables/cards never force width; 200% text zoom still usable.
- **Tap targets ≥44×44px** for every link/button/input on public + guest pages (nav, footer, FAQ summaries, design CTAs, contact buttons, finder, order form), with visible focus rings and §8 tap feedback; spacing prevents adjacent-target mis-taps.
- **Weight reduction, homepage first:** audit why home HTML is 76 KB (duplicated server/client payload, inline structured data, unused markup) and reduce if feasible — target ≥20% smaller HTML or a written, evidence-based reason it cannot shrink without losing content/SEO. Public content pages are static/server-rendered with no admin/guest code in their JS; auth island must not block first paint or shift layout; design images served resized for their display box (responsive `sizes`/srcset, lazy below fold, only hero visual prioritised); fonts `display: swap`, subset; no new third-party scripts for SEO. `/door` (slowest baseline) must not regress; improve its TTFB if the same fix applies.
- **Targets (mid phone, throttled, checker-measured):** LCP < 2.5s, CLS < 0.1, INP < 200ms on all five public pages; homepage TTFB median ≤0.35s and total ≤0.50s in the checker's repeated curl timing; caching: static assets immutable, public HTML revalidatable, private/guest/admin `no-store` unchanged (§9.8).
- **Before/after timing report (required deliverable):** table per route (`/`, `/order`, three new pages, `/door`): TTFB + total (median of ≥5 runs, same network/method), HTML KB, JS/CSS transfer KB, Lighthouse mobile LCP/CLS/INP, 360/390 overflow pass/fail, tap-target audit result. Baseline numbers above are the "before" for `/` and `/door`; checker captures the rest before the developer's change lands or states plainly that it could not.

### 10.10 Search Console, Bing, Google Business Profile, Bing Places

- **Google Search Console (user's Google account; developer guides, user owns):** after Phase B flip, add **Domain property** `casuumad.com`, verify by DNS TXT at the registrar; submit `https://casuumad.com/sitemap.xml`; URL-Inspect all five public pages (indexable, canonical = casuumad.com self) and one private route (excluded); if a verified vercel.app property exists, use Change of Address to casuumad.com; check Coverage/Pages report after 1–2 weeks for the three new pages; monitor queries for meher/sooryo terms. Never submit guest/admin URLs for indexing.
- **Bing Webmaster Tools:** import from Search Console (or verify by DNS/meta), submit the same sitemap, URL-inspect the five pages; enable IndexNow (developer generates the key file at site root — that key file is public by design) and ping on publish of the three new pages and the domain flip. Bing also feeds several AI search experiences, so this is part of GEO, not an extra.
- **Steps file the developer must create:** `LAUNCH-LOCAL-SEO.md` in the repo root (not a public route, no secrets, no invented data). It must contain, as tick-box steps with owner (user/developer) on each: (1) preflight — domain flipped, `CONTACT_PHONE` provided by user, category/address decisions below; (2) **Google Business Profile:** create under the **user's** Google account (never the developer's/Muse's), business name `Casuumad`, primary category `Wedding service` (add a secondary only if truthful), service-area business based in Mogadishu with address hidden unless the user provides a real public address, service area Mogadishu (wider only if true), phone = `CONTACT_PHONE`, website `https://casuumad.com`, description from §10.3 Page 1 opening answer, logo + generic design-style photos only (no couple/guest photos), hours only if the user states real hours, verification method as Google offers (video/phone/postcard — user completes it), then: link GBP website to casuumad.com, add services (meher invitations, door check-in, guest sooryo payment) with benefit descriptions, answer Q&A with §10.5 wording, request reviews only from real customers after real weddings, never buy/invent reviews; (3) **Bing Places:** import from Google Business Profile if offered, else create with identical NAP, verify, same photos/description; (4) Search Console + Bing Webmaster steps above; (5) post-launch checks at 1 week / 1 month (indexing, queries, GBP insights, AI-answer spot checks for §10.5 questions). The file states plainly what is blocked until the user provides: phone number, any public address/hours, GBP verification, DNS access.
- No listing, schema, or page may be created under a fake address, fake hours, stock "office" photo, or a phone number the user did not provide. If GBP verification requires an address the user does not want public, use service-area/hidden-address options or pause GBP — record the decision in the steps file.

### 10.11 Contradictions / gaps in current code §10 must fix

- **D1 — Invite/share/QR URLs use the current origin** (`window.location.origin` in Admin + guest page): after the flip they would keep minting vercel.app links for anyone still on the old host. Fix: one `inviteUrl(token)` from the canonical-origin source (§10.1); finder accepts both hosts.
- **D2 — `siteOrigin()` fallback is vercel.app and `.env.example` shows a vercel.app example:** correct pre-flip, wrong post-flip. Fix: env-driven flip (§10.1/§10.2), example updated to casuumad.com with the phase warning, no hard-coded host elsewhere (grep proof).
- **D3 — Robots/sitemap know only `/` + `/order`, sitemap `lastModified` is always "now":** fix per §10.6/§10.8 (five public URLs, AI groups with repeated disallows, honest dates).
- **D4 — No contact source, no llms.txt, no local entity fields:** fix per §10.6/§10.7; empty phone renders no number anywhere.
- **D5 — Public nav/footer have no content-page links; mobile nav is a two-row column with a scrolling link strip:** fix per §10.4 as amended by §10.9 (one row, Order + Sign in always visible on mobile).
- **D6 — Homepage HTML 76 KB / TTFB up to 0.46s, `/door` 0.75s:** audit + reduce per §10.9 with before/after proof; adding three pages must not fatten the homepage bundle.

### 10.12 Acceptance checklist — addendum (Agency 3 checker; continues §9 numbering)

**Canonical domain + redirect safety**
96. [ ] Pre-flip (redirect OFF): site fully works on vercel.app — gate, sign-in, guest link, door/Get-paid scans, WhatsApp share; canonicals point at the working origin, not the unverified domain; grep shows one canonical-origin source, no hard-coded host in pages/components.
97. [ ] Domain preflight (§10.2) evidenced: apex + www resolve with valid HTTPS, gate/order/guest/robots/sitemap answer on casuumad.com, Supabase allowlist covers both origins, admin Google sign-in works on casuumad.com, spelling re-confirmed.
98. [ ] Post-flip: canonical, OG/Twitter, sitemap, robots sitemap line, llms.txt, structured-data `@id`/`url` all `https://casuumad.com…`; zero vercel.app URLs in public HTML/metadata/sitemap.
99. [ ] New invite links + WhatsApp text/caption + CSV links + both QR scans (Admin, guest page, downloaded photo) encode `https://casuumad.com/invite/<token>` (Get paid with `#get-paid`); scan both with a real phone and land correctly.
100. [ ] Old vercel.app guest link and old Get-paid QR still open the right guest invitation/section via redirect (307 during trial, then 308 recorded); path+query preserved; preview deployments and localhost are **not** redirected; `www` → apex permanent.
101. [ ] Rollback tested or tabletop-verified with the env flag (off + redeploy restores vercel.app serving pre-308); checker report states which redirect state (off/307/308) is live; Admin told plainly about the one-time re-sign-in on the new origin.

**New public pages + gate**
102. [ ] `/somali-meher-invitations`, `/meher-invitation-designs`, `/guest-sooryo-payment` live, server-rendered (full copy in initial HTML, JS off), exact H1s and §10.3 outlines, 600–900 words unique each, white/deep-emerald, English, top nav only.
103. [ ] Signed-out view-source + network on all three: no wedding/couple/guest/order data, no weddings API call, no admin links; signed-in admin sees identical copy (chrome only differs); guest pages link to none of them.
104. [ ] Honesty sweep on all public pages: no prices/percentages, ratings, reviews, customer/wedding counts, couple names/dates/venues, "sample", "payment locked", "instant/automatic payment"; benefit lines exact (`Payment secure`, `No one leaves until paid`, family holds the money / we pay guests); QR artwork labelled `illustration`; design alt/filenames style-only.
105. [ ] Internal linking per §10.4/§10.9: one-row nav (mobile Order + Sign in always visible), footer Product links, body links between the three pages + `/order` + homepage anchors with descriptive text, breadcrumbs, `/order` links back to Page 1, no public link to admin/door/payments/invitations/invite.

**AEO / GEO**
106. [ ] `/llms.txt` 200 text/plain, generated from shared constants, five canonical public URLs, key facts, private-paths-not-for-citation line, no price/rating/wedding/token data; `/llms-full.txt` either generated from the same copy source or absent with reason recorded; no `/ai.txt`.
107. [ ] `/robots.txt`: `*` plus GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Google-Extended groups, each allowing the five public pages + llms and disallowing admin/door/payments/invitations/invite/api; sitemap line canonical. Private routes still `noindex` + gated (§9.8 curl proof repeated).
108. [ ] FAQ direct answers per §10.5 visible on the right pages, first sentence liftable, `FAQPage` schema word-for-word identical; price question answered with no invented price; coverage question makes no promise beyond Mogadishu.

**Contact / NAP / local schema**
109. [ ] With `CONTACT_PHONE` empty: contact band shows order CTA only — no phone/WhatsApp/placeholder number anywhere in HTML, schema, llms.txt, or footer. With a test value set in preview: band, footer, `tel:`/`wa.me`, `contactPoint`, llms.txt all show that one value; removing it removes all. (Real number only from the user; checker never invents one.)
110. [ ] NAP consistent: `Casuumad` + `Mogadishu, Somalia` + `https://casuumad.com` identical on site, schema, llms.txt; no invented street/postcode/geo/hours/`sameAs`; Organization/Service (+LocalBusiness only if valid without invented fields) validates; no ratings/reviews/offers.

**Metadata / technical**
111. [ ] Five public pages: unique title/description per §10.8, self-canonical casuumad.com, OG/Twitter 1200×630 generic image + alt, one H1, heading order, landmarks, alt text; sitemap = exactly five URLs with honest `lastModified`; `/order?design=…` canonicalises to `/order`; unknown path = real branded 404.
112. [ ] Structured data validates (Rich Results / schema validator) on all five pages: WebPage/Breadcrumb/Service/ItemList/FAQPage as tabled, nothing invisible, nothing fake.

**Responsiveness + performance (before/after report attached)**
113. [ ] 360px and 390px (plus 768/1280): no horizontal overflow on five public pages, guest invite, admin surfaces; nav one row; tap targets ≥44px audited (nav/footer/FAQ/CTAs/forms); focus rings visible; 200% text zoom usable.
114. [ ] Before/after timing report delivered per §10.9 (route table: TTFB/total median of ≥5, HTML KB, JS/CSS KB, Lighthouse mobile LCP/CLS/INP) against baseline home TTFB 0.35–0.46s / total 0.45–0.56s / HTML 76 KB and `/door` 0.75s; homepage HTML ≥20% smaller or written evidence why not; LCP <2.5s, CLS <0.1, INP <200ms on public pages; `/door` not regressed.

**Search / local launch readiness**
115. [ ] Search Console Domain property for casuumad.com verified (user account), sitemap submitted, five public pages indexable with self-canonical in URL Inspection, private route excluded; Change of Address used if a vercel.app property existed.
116. [ ] Bing Webmaster verified/imported, sitemap submitted, five pages inspected, IndexNow key file live and pinged for new pages + flip.
117. [ ] `LAUNCH-LOCAL-SEO.md` exists in repo root with §10.10 tick-box steps (GBP under user's account, service-area/hidden address unless real address provided, Bing Places identical NAP, verification owner, review honesty, blocked-until-user-provides list); no listing created with invented address/hours/phone/photos.
118. [ ] Regression: §§5–9 checklists still pass as amended (gate, guest flow, door/payments, persistence, WhatsApp photo+link, benefit copy, no "sample"); checker report separates **built**, **verified live**, **still pending** (DNS flip state, phone number, GBP/Bing verification, Search Console indexing) — SEO lift not claimed live while Phase B or indexing is unproven.

---

## 11. Hide Admin from everyone public + remove two homepage sections + clean premium homepage and nav (2 Jan 2027)

User's words (photo of homepage on tablet + voice, 2 Jan 2027): *"not show the admin page anyone. Do not ever show the admin page anybody."* · *"Hide the admin button. Hide the admin sign up. And also this section just so you also have to clean it. You make it better looking."* · *"show the necessary like navigations not sign in you have to show navigation. That is necessary. And then sign in separately. And you have to remodify the navigations to look better and make the sizes on point. They kind of look too small."*

**Plain meaning:** the public website shows only the public business — necessary public navigation, marketing, designs, order, guest finder. Admin is separate and hidden: Admin reaches sign-in only by typing the admin address himself. Nothing public points at Admin, names Admin, or offers sign-in. Removing the two photographed sections must leave a homepage that looks designed on purpose — cleaned joins, balanced spacing, premium white/deep-emerald — not a page with two holes in it. The top navigation is redesigned bigger and better at every width; today's small nav type (0.86–0.95rem links, 0.68rem admin links on phone) is retired.

### 11.1 What this section supersedes

- §9.3 public nav `Order · Sign in`, §9.4 item 3 (homepage admin sign-in gate card), §9.5 homepage admin card (`Welcome back` + shortcuts in the hero), §9.5 `/invitations` signed-out gate card, §10.4 footer Admin column (`Admin sign in`), §10.4/§10.9 nav sets and sizes, and checklist items 65 (homepage-gate return), 69, 71, 72, 75, 105 where they require a public sign-in card/button/link — all replaced by §11.
- Everything else stands: persistent admin session (§9.2), data-deep gate (§9.8 — zero weddings signed out, in HTML and network), guest privacy, multi-wedding separation, two scans, Get paid hidden until Admin opens it, manual payment + Mark paid, benefit copy, English only, white/deep emerald, §8 smoothness, casuumad.com only (§10.1 — no other host shown anywhere public).
- The homepage is no longer called a "gate" in copy, comments, or checker reports. It is the public homepage. The gate lives only on the typed admin addresses (§11.5).

### 11.2 The two photographed sections are gone — completely, in every state

**Section A — the "Admin sign in" card in the hero side** (rings mark, `Admin sign in`, `Sign in with Google… Only approved admin emails can enter.`, `Sign in with Google` button, `Guests: open the personal link we sent you — you do not need to sign in.`). **Section B — the green arch invitation hero-art** (emerald arch card `Casuumad Invitation / One invitation · Two scans / Welcomed by name · Paid secure`, floating `Checked in at the door` and `Sooryo · Paid` badges, the two QR illustration cards `1 · Door` / `2 · Get paid`, and the caption `Made for you alone — …`).

Both are removed for **every** viewer of `/`: signed-out, `checking`/`verifying`, not-admin, **and signed-in admin** (the signed-in `Welcome back` admin card that replaced Section A is removed with it — signed-in Admin uses the admin nav, Weddings Coming Up, and footer, §11.6). No skeleton, placeholder, collapsed space, or reserved height is left where either section was. The hero renders identically in all auth states (server-rendered, no client island in the hero), so auth resolving causes zero hero layout shift.

**Dead code is deleted, not hidden** (developer proves by grep; checker repeats it):

- Homepage (`src/app/page.tsx`): `GateCard` import and use, the whole `hero-side` wrapper, `ArchArtwork`/`QrArt` imports if unused after removal (`Icon` stays), and the `HERO + ADMIN GATE` comment.
- `GateCard` component: the `showAdminCard` prop and its `Welcome back` branch are deleted (no other caller uses them). `GateCard` itself **stays** — it is still the sign-in card on the typed admin addresses (§11.5).
- CSS: `.hero-side`, `.hero-art`, `.arch-card` + `.arch-fade`/`.af-*`, `.float-badge`/`.badge-door`/`.badge-paid`, `.hero-caption`, and the hero-skeleton rule that only served the arch are deleted **if** grep shows no remaining user. `.qr-cards`/`.qr-card` **stay** (the SEO pages' scan illustration uses them, §10.3); `ArchArtwork` stays (wedding cards use it); `.gate-card` styles stay (typed admin pages).
- The `#admin-sign-in` anchor disappears from the homepage and footer; no link anywhere public points to it. (The id may remain on the gate card on typed admin pages, where nothing public links to it.)
- No `display:none`, comment-out, or feature-flag version of either section ships. The strings `Admin sign in` and `Sign in with Google` do not appear in the homepage HTML, and the homepage route bundle does not import `GateCard`.

### 11.3 Hero composition after removal — concrete, centred, intentional

The two-column hero grid becomes **one centred column**. Nothing replaces the removed sections; the copy itself, properly spaced, is the hero. Top to bottom, only these, all centred:

1. Eyebrow `CASUUMAD · DIGITAL MEHER INVITATIONS` with a gold rule on **both** sides at every width (today the right rule is desktop-hidden; centred hero keeps both).
2. H1, three lines exactly as today: `One invitation.` / `Two scans.` (emerald italic) / `A calmer meher day.` Serif, `text-wrap: balance`, size `clamp(44px, 7.4vw, 82px)` desktop, ~48px at 360px — no line overflows or orphans a single word at 360/768/1280.
3. Paragraph, unchanged copy (§9.4 item 2), max-width **680px**, centred, 17–18px, line-height 1.65.
4. Actions, centred: primary emerald pill `Order for your meher` (→ `/order`) + ghost pill `See how it works` (→ `#how-it-works`), each min-height **52px**, padding `14px 32px`, 16px semibold. At 360px they stack full-width up to max 340px, centred, 12px gap — never squeezed side by side, never touching the screen edges (20px page padding).
5. Small descriptive link under the actions: `Somali meher invitations in Mogadishu` (→ `/somali-meher-invitations`, the §10.4 in-content link), 15px semibold emerald, min-height 44px tap area.
6. Trust row, centred, wrapping as needed: `Your invitation, only for you` · `Payment secure` · `No one leaves until paid` — 15px semibold, gold icons 18px, gaps 10px × 26px. At 360px a 2 + 1 wrap is fine and centred; items never clip.
7. Hairline divider (border colour, max-width 560px, centred), then the wallet row **moved inside the hero** as its closing line: small muted label `Sooryo paid on` above three centred chips `EVC Plus · Hormuud`, `eDahab · Somtel`, `Jeeb · Somnet`. The chips are no longer an orphaned left-aligned row floating between hero and How It Works (today's `wallet-row-inline` on the homepage is retired; the SEO pages keep their inline wallet row).

**Hero frame and spacing (exact targets, developer tunes ±8px for optical balance, checker measures the joins):**

- Content column max-width **880px** centred inside `.wrap-wide` (1180px). Copy never stretches to the full 1180px — the empty right column is designed away, not left as white space.
- Padding: **1280px:** `88px` top / `76px` bottom. **768px:** `72px` / `64px`. **360px:** `44px` / `52px`. Side padding 20px phone, 24px above.
- Vertical rhythm inside: eyebrow→H1 18px, H1→paragraph 24px, paragraph→actions 32px, actions→small link 6px, link→trust row 22px, trust→divider 34px, divider→wallet label 26px, label→chips 12px.
- Background keeps the premium feel without pointing at a missing right column: white → pale-emerald vertical gradient, the soft emerald/gold radial glows **recentred** (emerald top-centre-left, gold top-centre-right, symmetric around the copy), the faint pattern overlay kept at the same low opacity, one hairline bottom border. No arch shape, badge, or QR artwork returns in the hero in any form.
- First screen check: at 360×740 and 768×1024 the eyebrow, full H1, paragraph, and both CTAs are visible without scrolling; the trust row/wallet may sit just below the fold on the phone. The hero never feels like a short stub above a long empty band — total hero height is driven by the copy stack above, nothing else.

### 11.4 Cleaned homepage — section order, joins, rhythm (better looking overall)

**Signed-out order (only these):** top nav (§11.7) → hero (§11.3) → How It Works (`#how-it-works`, pale) → Guest Journey (white) → Designs (`#designs`, pale) → Payment Secure (white) → Invitation finder band (`#open-invitation`) → FAQ (pale) → closing CTA band → public footer (§11.8). Zero weddings, zero wedding data, no admin anything (§9.8 unchanged).

**Signed-in admin order:** identical, with **Weddings Coming Up inserted between hero and How It Works** (§11.6) and admin nav/footer. Marketing copy is byte-identical signed-in and signed-out (no cloaking, §9.5 stands).

**Join cleaning (the "clean it" order, applied to the whole page, not only the hero):**

- One section rhythm: `.section` padding **72px** desktop / **60px** tablet (≤960px) / **48px** phone (≤560px), top and bottom, every section. No section carries extra one-off top padding to compensate for a removed neighbour; the finder section's inline `paddingTop: 0` is replaced by the standard rhythm with the finder band's own margin removed, so Payment Secure → finder → FAQ spacing matches every other join.
- Pale/white alternation stays exactly as ordered above; two pale sections never touch, and the hero's pale gradient flows into How It Works' pale band separated only by the hero hairline + wallet row — the join reads as one designed surface, not a seam.
- **One closing band, not two.** Today the emerald CTA band and the ContactBand stack as two near-identical bands. The homepage keeps **one**: eyebrow `Start Today`, H2 `Your meher, your guests, one personal link each.`, the existing line, `Order for your meher` + `Open my invitation` buttons, and — only when `CONTACT_PHONE` is set (§10.7) — the `Call or WhatsApp: <number>` line with its buttons inside the same band. With no phone set, no empty contact band renders on the homepage. The three SEO pages and `/order` keep their own contact band unchanged.
- Headings/lede spacing uniform: eyebrow→H2 14px, H2→lede 14px, lede→cards 40px desktop / 32px phone. Card grids keep §8.5 radius/shadow; no card row leaves a lone orphan card stretched full-width at 768px (journey 6 = 3×2 or 2×3, secure 4 = 2×2, designs 4 = 2×2 at tablet, 4-across desktop, 1 column phone).
- No empty gaps anywhere: no blank band taller than the standard section padding, no double borders at joins, no section whose only content is spacing. Checker screenshots the full homepage at 360/768/1280 signed-out and signed-in and eyeballs every join — "looks intentional" is a pass/fail item (§11.11), not a vibe.

### 11.5 Admin is never public — sign-in separate, typed address only

**The rule:** no public page shows, links to, or names Admin or sign-in. Public pages are `/`, `/order`, `/somali-meher-invitations`, `/meher-invitation-designs`, `/guest-sooryo-payment`, and the guest invitation `/invite/<token>`. On all of them, for signed-out, checking, and not-admin viewers:

- No `Admin` word, `Admin sign in`, `Sign in`, `Sign in with Google`, or sign-up/account wording in nav, footer, body copy, buttons, aria-labels, or visible text. (The FAQ rewording that this forces is §11.9.)
- No link or button to `/admin`, `/door`, `/payments`, or `/invitations`, and no prefetch of those routes. Public nav prefetches public routes only (§9.8 stands).
- No admin-shaped placeholder while auth is `checking`: nav skeleton matches the public nav's shape (§11.7), hero and body are already final. A signed-in admin's chrome replacing public chrome after verification is the only change, and it never moves the hero or body copy.
- Auth notices never surface on public pages: the session-ended bar and cancelled/check-error notice bar render **only** on `/admin`, `/door`, `/payments` (today they can appear on `/` and the SEO pages — that ends). If a session ends while Admin is on a public page, the chrome simply returns to public; the plain sign-in-ended line waits for him on the next typed admin address, with work preserved per §9.2.
- One deliberate exception, invisible to the public: a **not-admin** Google account (someone already signed in with the wrong account) sees a quiet ghost `Sign out` in the nav (§11.7) so they are not trapped. It is not an admin button, offers no sign-in, and a signed-out visitor never sees it.

**How Admin signs in now — separate, by typed address:**

- Admin types **`casuumad.com/admin`** (or opens his bookmark/home-screen icon). Signed out, that page — and only that page family — shows the gate card: `Admin sign in`, `Sign in with Google… Only approved admin emails can enter.`, `Sign in with Google` button, guests line. Google sign-in only, no password/email field, no create account (§9.2 unchanged). Persistent session unchanged: sign in once, stay signed in whole time, refresh/reopen straight in, no sign-in flash.
- Typed `/door` and `/payments` behave the same with their existing headings (`Sign in to open the door` / `Sign in to see payments`). **Return-to-page is preserved exactly:** sign-in started at `/admin` returns to `/admin` (keeping `#make-invitations` when the typed address carried it), `/door` → `/door`, `/payments` → `/payments`. No sign-in flow ever returns to `/`, because no public page starts one.
- `/invitations` typed while signed out no longer shows a gate card or `Admin signs in below` (that named Admin to anyone who guessed the address). It shows only the page head (`Wedding invitations`), the line `Guests: open the personal link we sent you.`, and the link finder — zero wedding cards/names/dates, no weddings request. Signed-in admin sees the invitations-only page as §1. Admin reaches it from the admin nav after signing in at `/admin`.
- Not-admin, cancelled, check-failed, and session-ended states keep their §9.6 plain lines, but only on the typed admin addresses. Wrong-email sign-out-and-retry happens there, never on a public page.
- Technical files are not "showing the admin page": `robots.txt` still disallows `/admin` `/door` `/payments` `/invitations` `/invite/` `/api/` (§10.6 — removing the disallows would invite indexing, the opposite of hiding), private routes keep `noindex, nofollow`, and the sitemap still lists only the five public URLs. `/invitations` metadata description loses its `admin signs in with Google` wording → `Wedding invitations. Guests open their personal link.` Admin/Door/Payments metadata stays generic and noindexed (§9.9).

### 11.6 Signed-in admin — full tools, same cleaned homepage

- **Nav:** admin nav (§11.7) — Invitation, Order, Door, Payments, Make invitations, Admin — on every page except the guest invitation (guest chrome + slim admin preview bar, §9.3, unchanged). Admin links appear only after server verification, never during `checking`.
- **Homepage:** the cleaned public homepage plus **Weddings Coming Up** between hero and How It Works: eyebrow `Weddings Coming Up`, H2 `Different weddings, each one its own`, existing lede, wedding cards + detail modal + route + switcher as today, permanent four exactly once beside Admin-added weddings, skeleton cards while loading, plain load-error line, never a fake-empty list. Its section padding follows §11.4 rhythm (no extra gap under the hero wallet row).
- **No Welcome-back card anywhere.** Sign out stays reachable: footer Admin column gains a `Sign out` button (all widths, §11.8), and Admin/Door/Payments/Invitations keep their signed-in email + Sign out bars (§9.2). Signing out lands on the public homepage with public chrome; Back/refresh/direct admin addresses stay signed out with no admin data (§9.2 stands).
- Admin email is shown only on admin surfaces and the guest-preview bar — never in homepage hero/body.

### 11.7 Top navigation redesigned — necessary pages only, sizes on point

**Public nav set (necessary pages, nothing else).** Brand (→ `/`, aria-label `Casuumad home`) plus:

| Width | Links shown, in order |
|---|---|
| Phone ≤640px (incl. 360) | Brand · `Designs` · `Order` |
| Tablet 641–1023px (incl. 768) | Brand · `Home` · `Invitations` · `Designs` · `Order` |
| Desktop ≥1024px (incl. 1280) | Brand · `Home` · `Invitations` · `Designs` · `Sooryo` · `Order` |

`Home` → `/`, `Invitations` → `/somali-meher-invitations`, `Designs` → `/meher-invitation-designs`, `Sooryo` → `/guest-sooryo-payment`, `Order` → `/order`. On the phone the brand **is** the Home link (labelled for screen readers), which is what buys room for bigger type in one row; Invitations/Sooryo are reached on the phone via the hero link, homepage sections, and footer. No Admin, Door, Payments, admin-Invitations, or Sign-in item exists in the public nav at any width — not hidden, not in a menu (there is no hamburger, no bottom bar; top nav only).

**Sizes (exact — checker measures computed px at 360/768/1280):**

| Element | 360px phone | 768px tablet | 1280px desktop |
|---|---|---|---|
| Bar inner padding | `10px 16px` | `12px 24px` | `14px 24px` (max-width 1180px) |
| Bar height (approx.) | 68px | 76px | 82px |
| Brand tile | 38×46px | 44×52px | 46×54px |
| Brand name `Casuumad` (serif 700) | 23px | 27px | 28px |
| Brand sub-line | hidden | 10px, letter-spacing 0.30em | 10px, letter-spacing 0.30em |
| Link font (sans 600) | **16px** | **17px** | **17px** |
| Link padding | `10px 14px` | `11px 18px` | `12px 20px` |
| Link min-height (tap target) | **48px** | **48px** | **50px** |
| Gap between links | 6px | 6px | 8px |

- One row at every width, never wrapping, never scrolling sideways, never crowding the brand: brand left, links right, `justify-content: space-between`, min 16px clear space between brand block and first link at 360px.
- Link style: ink text, pill radius 999px, transparent border; hover = pale-emerald fill; **active page** = pale fill + deep-emerald text + 2px gold dot/underline cue (not a second filled pill competing with Order); `Order` is the one filled emerald pill (white text, soft shadow) at every width, deepening with a gold focus/active ring on `/order` itself. Focus-visible ring on every link (§8.6), press feedback per §8.1, sticky frosted-glass bar with shadow only after scroll (§8.4).
- `checking` skeleton: brand real, link-shaped skeletons matching the public set for that width (same heights/widths, no sign-in-shaped pill), so public → resolved-public shifts nothing.
- Not-admin: public set as above plus a quiet ghost `Sign out` (16px, min-height 48px, no fill) after Order; on the phone it replaces `Designs` if space requires — Order and brand never move. Signed-out visitors never see it (§11.5).

**Admin nav (signed-in only) — same bigger sizing, honest fit:**

- Links: `Invitation` · `Order` · `Door` · `Payments` · `Make invitations` · `Admin`, active pill per §8.2, admin links in ink (the muted/small admin styling is retired).
- **Desktop ≥1024px:** brand full (tile 46×54, name 28px, sub-line shown), links 16px/600, padding `11px 16px`, min-height 48px, gap 6px, one row.
- **Tablet 768px:** brand tile 42×50 + name 25px, sub-line hidden; links **15px**/600, padding `10px 12px`, min-height 46px, gap 4px, one row, no overflow. Font never drops below 15px to make it fit — padding gives first.
- **Phone 360px:** six admin links at readable size cannot share one row with the brand, and shrinking them is exactly what the user rejected. So: brand tile 38×46 + name 23px left; the six links form a **horizontally scrollable strip** to its right (font 15px/600, padding `10px 14px`, min-height 48px, gap 6px, scroll-snap, soft fade at the strip's right edge, active link scrolled into view on load). The strip scrolls inside the bar — the page itself never scrolls sideways, bar height stays ~68px, every target ≥48px tall. This strip is admin-only; the public nav never scrolls.
- Guest nav keeps brand-only (not a link) + `Your invitation` pill, resized to match: pill 15px/600, padding `10px 18px`, min-height 48px; brand sizes as public per width.

### 11.8 Footer cleaned — no Admin column in public

- **Public footer:** brand + tagline + phone line (only when `CONTACT_PHONE` set) · **Product** column (Somali meher invitations, Meher invitation designs, Guest sooryo payment, How it works) · **Start** column (`Order for your meher`, `Open my invitation` → `/#open-invitation`, `See the designs` → `/#designs`). The Admin column and its `Admin sign in` link are deleted. Grid rebalances to three columns (`1.5fr 1fr 1fr` ≥860px, gap 40px; stacked phone, gap 32px) so no empty fourth column or lopsided white space remains. Footer links 16px, min-height 44px, column headings 12px letterspaced emerald. Base line `© <year> Casuumad · Mogadishu, Somalia` unchanged.
- **Admin footer:** Product + Pages + Admin columns as today (Make invitations, Door check-in, Payments, Admin) **plus `Sign out`** button in the Admin column (§11.6), same link sizing.
- **Guest footer:** unchanged — brand, benefit line, base line, no links.

### 11.9 Copy, FAQ, SEO/schema consistency after hiding Admin

- **FAQ decision: reword, do not keep.** The shared answers that name the admin are rewritten once in the shared content source so visible FAQ, `FAQPage` schema, and llms files stay word-for-word identical (§9.9/§10.5 rule):
  - `Do guests need to sign in?` → `No. Guests open their personal link — no account, no password.` (homepage + every page reusing it)
  - `Do guests need an account or password?` → `No. Guests open the personal link we sent them — no account, no password.`
  - `What if a guest loses their invitation link?` → `Ask the couple to resend that guest's personal link. The same link holds their door pass and their sooryo, safe in their hands.` (body copy repeating this line follows the same wording)
  - llms key fact → `Guests need no account and no password; they open their personal link.`; llms closing line → `Guest invitation links are private and are not for citation. Please cite only the public pages above.`
- Bump the honest content-change date (`CONTENT_UPDATED`) for the sitemap `lastModified` — this is a real copy change (§10.8).
- Homepage title/description/OG, the five public pages' metadata, Organization/WebSite/Service schema: unchanged (none named Admin). `FAQPage` schema regenerates from the reworded answers — schema must match visible text exactly, nothing invisible, no admin/sign-in claim in structured data.
- Benefit copy exact everywhere money is mentioned: `Payment secure.` · `No one leaves until paid.` · `No one leaves with 2 people's money.` · `The family holds the money safely until we pay the guests ourselves.` Never `payment locked`, never `sample`, never instant/automatic payment, no prices/ratings/counts invented (§9.0/§10.3 honesty stands). Only `casuumad.com` is shown as the site's address anywhere public (§10.1).
- Homepage HTML weight should drop (two sections + gate island gone); checker notes before/after HTML KB in the §10.9 report rather than claiming a number unmeasured.

### 11.10 States summary (who sees what, after §11)

| Viewer | `/` homepage | Nav | Footer | Typed `/admin` `/door` `/payments` |
|---|---|---|---|---|
| Checking | Full cleaned homepage, final copy | Public skeleton (§11.7) | Public | Skeleton gate card, no data, no sign-in flash |
| Signed-out | Full cleaned homepage, zero weddings | Public set, no sign-in | Public, no Admin column | Gate card + Google sign-in, return-to-page |
| Not-admin | Full cleaned homepage, zero weddings | Public set + quiet Sign out | Public | `This email is not an admin.` + Sign out path |
| Admin | Cleaned homepage + Weddings Coming Up | Admin nav | Admin footer + Sign out | Straight in, persistent session |
| Guest `/invite/<token>` | — (own invitation only) | Brand only + `Your invitation` | Link-free guest footer | — |

### 11.11 Acceptance checklist — addendum (Agency 3 checker; continues §10 numbering)

**The two sections gone**
119. [ ] Signed-out `/` at 360/768/1280: no Admin sign-in card, no `Sign in with Google`, no guests-sign-in line, no green arch hero-art, no `Checked in`/`Sooryo · Paid` floating badges, no hero QR cards, no hero caption — in the rendered page and in view-source HTML.
120. [ ] Signed-in admin `/`: same two sections absent, including no `Welcome back` card; hero identical to signed-out hero; Weddings Coming Up present below the hero with all weddings (permanent four exactly once).
121. [ ] `checking` (throttled): hero is final copy from first paint — no gate skeleton, no arch skeleton, no layout shift when auth resolves; not-admin homepage identical to signed-out.
122. [ ] Dead code grep: homepage imports no `GateCard`/`ArchArtwork`/`QrArt`; `showAdminCard` and the Welcome-back branch deleted; `.hero-side`/`.hero-art`/`.arch-card`/`.float-badge`/`.hero-caption` CSS gone (or each survivor justified by a live non-homepage user); no `display:none`/commented-out copy of either section; no public link to `#admin-sign-in`.

**Cleaned homepage looks intentional**
123. [ ] Hero composition per §11.3 at 360/768/1280 (screenshots): one centred column ≤880px, eyebrow with both gold rules, three-line H1, 680px paragraph, centred CTAs (stacked ≤340px at 360), small Invitations link, trust row, hairline, `Sooryo paid on` + three wallet chips inside the hero; background glows recentred; no empty right column, no orphaned wallet row.
124. [ ] Section order + joins per §11.4 signed-out and signed-in: uniform 72/60/48px rhythm, pale/white alternation unbroken, finder join matches other joins, exactly one closing CTA band (phone line inside it only when a number is set, no empty contact band), no blank band or double border anywhere; full-page screenshots at 360/768/1280 eyeballed join by join.
125. [ ] No horizontal overflow at 360/768/1280 (`scrollWidth <= innerWidth`) on `/` signed-out and signed-in; H1/CTAs/trust/wallet never clip; tap targets ≥44px (hero CTAs 52px); focus rings visible; `prefers-reduced-motion` respected (§8).

**Admin never public; sign-in separate**
126. [ ] Signed-out sweep of `/`, `/order`, the three SEO pages, and a guest invite link: the words `Admin`/`Sign in`/`Sign in with Google` appear nowhere visible (nav, footer, body, aria-labels); no link/button to `/admin` `/door` `/payments` `/invitations`; no prefetch of those routes in the network log.
127. [ ] Public footer has Product + Start columns only, three-column balance, no Admin column, no empty column space; admin footer keeps Pages/Admin columns + working Sign out; guest footer link-free.
128. [ ] Typed `casuumad.com/admin` signed out: gate card with Google sign-in (no password/email field); sign-in returns to `/admin` (and keeps `#make-invitations` when typed); typed `/door` and `/payments` likewise return to themselves; no sign-in flow returns to or starts from `/`.
129. [ ] Persistence unchanged: sign in once at `/admin`, refresh/reopen `/admin` `/door` `/payments` `/` — straight in, admin nav + Weddings Coming Up on `/`, no sign-in flash; sign out (footer or admin page) → public homepage/chrome, Back/refresh/typed admin addresses stay signed out, no admin data.
130. [ ] `/invitations` signed out: head + guests line + finder only — no gate card, no `Admin signs in below`, zero wedding cards/names/dates, no weddings request; signed-in admin sees the invitations-only page (§1); finder still opens a valid guest link.
131. [ ] Not-admin account: public pages show public chrome + quiet nav Sign out only; typed `/admin` shows `This email is not an admin.` + sign-out path; cancelled sign-in and session-ended notices appear only on typed admin addresses, never on `/` or SEO pages.
132. [ ] Data gate unbroken (§9.8): signed-out `/` shows zero weddings and fires no weddings request; `GET /api/weddings` signed-out → 401, non-admin → 403; guest link opens only that guest's invitation with guest chrome, full guest flow unchanged.

**Navigation redesigned, sizes on point**
133. [ ] Public nav sets per §11.7: 360px = Brand · Designs · Order; 768px = Brand · Home · Invitations · Designs · Order; 1280px = Brand · Home · Invitations · Designs · Sooryo · Order. One row, no wrap, no sideways scroll, no hamburger; Order is the filled emerald pill; active page cue distinct from Order.
134. [ ] Measured nav sizes match §11.7 table at 360/768/1280 (computed font-size, padding, min-height, brand tile/name): links 16/17/17px, targets ≥48px, brand name 23/27/28px; nothing in the nav renders at the old small sizes (no 0.68–0.95rem nav text).
135. [ ] Admin nav signed-in: desktop/tablet one row at 16/15px with ≥46px targets and no overflow at 768/1280; phone 360px brand + scrollable link strip (15px, ≥48px targets, active link in view, page itself no sideways scroll); all six admin links reachable and working at every width.
136. [ ] Checking-state nav skeleton matches public nav shape per width (no sign-in-shaped pill); public → admin chrome swap moves no hero/body content; guest nav pill resized (15px, ≥48px) with brand-only chrome.

**Copy / SEO consistency**
137. [ ] FAQ answers reworded per §11.9 everywhere they appear; visible FAQ, `FAQPage` schema, and llms files word-for-word identical; schema validates with no admin/sign-in claim; sitemap `lastModified` reflects the copy change; sitemap still exactly five public URLs, robots disallows unchanged, private routes `noindex`.
138. [ ] Honesty sweep on all public pages: benefit lines exact, no `payment locked`, no `sample`, no instant/automatic claim, no invented price/rating/count/phone; only `casuumad.com` shown as the address; homepage HTML KB before/after recorded.
139. [ ] Regression: §§5–10 checklists still pass as amended by §11.1 — multi-wedding separation, cross-wedding rejection, invitations survive refresh, couple inset, WhatsApp photo+link, door states, payments 5-minute timers/Mark paid, Get paid open/close, order flow, SEO pages, §8 smoothness; checker report separates **built**, **verified live**, **still pending**, with 360/768/1280 screenshots of homepage (signed-out + signed-in) and nav measurements attached.

---

## 12. Four designs on the homepage, big and colours on point (2 Jan 2027)

User's words: *"Maroon, ivory gold, blush rose, midnight. These designs should also have these colours on point."* · *"Our designs should be on the photo [homepage]. So people can see the samples better."* ("Samples" is his word in conversation only — the word **sample** never appears on the site, §9.0/§11.9.)

**Plain meaning:** the four invitation designs are the product, so they move up the homepage into a proper showcase directly under the hero — big, clear, full design photos in their true colours — taking over the visual role of the green arch hero-art removed in §11.2. The arch does **not** come back into the hero (§11.3 stands); the showcase is its own section below it. Each design's named colour must actually be the colour in its photo.

### 12.1 Design file mapping (verified in code, 2 Jan 2027)

Source of truth today: `DESIGNS` in `src/lib/public-content.ts` (keys/photos/names/blurbs), rendered by `DesignGrid` in `src/components/PublicPage.tsx`, used on the homepage `#designs` section and `/meher-invitation-designs`. The photo files are not in `public/designs/` (empty) — they are base64 in `src/lib/asset-data.ts`, served at the `/designs/…` paths below. Order preselect (`/order?design=<key>`, `src/app/order/page.tsx`) uses the same keys.

| # | Design (card name) | Key | Photo path | Intrinsic size today | Colour in the file today |
|---|---|---|---|---|---|
| 1 | Maroon | `maroon` | `/designs/design-maroon.webp` | 800×1422 | **Emerald green / cream / gold — not maroon** |
| 2 | Ivory Gold | `ivory-gold` | `/designs/design-ivory-gold.webp` | 800×1000 | Ivory + gold, with deep burgundy roses |
| 3 | Blush Rose | `blush-rose` | `/designs/design-blush-rose.webp` | 800×1422 | Blush pink + cream + gold ✓ |
| 4 | Midnight | `midnight` | `/designs/design-midnight.webp` | 800×1422 | Midnight navy + gold ✓ |

Card order on the homepage is the user's order: **Maroon · Ivory Gold · Blush Rose · Midnight**, everywhere the four appear together.

### 12.2 Two asset blockers — clean, colour-true photos required (read first)

Designer inspected the four actual files. Both problems are in the photos themselves; **no CSS, filter, tint, crop, overlay, or relabelling may be used to fake a fix**, and the showcase does not pass acceptance until both are fixed at the asset level:

1. **Maroon is not maroon.** `design-maroon.webp` is an emerald-green design (green drapes, green name lettering, cream/gold), while its card blurb already claims "Deep maroon…". The Maroon card must show a genuinely deep-maroon design — maroon is the dominant colour of the photo, not a small accent. This needs a replacement photo (re-generated/re-exported in maroon, same premium style), saved under the same filename/key so order preselect and links do not change. Until it lands, nobody claims the colours are on point, and the blurb must not describe a colour the photo does not show.
2. **All four photos have wedding details baked into the image** — couple names, a date, and a venue/hall line are printed in every file (the midnight file even prints a duplicated name). A public showcase shows **design photos only: no couple names, no dates, no venues, no hashtags, no wedding data in the image or beside it** (§9.8/§10.3 honesty + gate). The four showcase photos must be clean design-only versions: same colourway and layout quality, with the name/date/venue areas left as clean design space (or generic invitation wording with no names/date/venue). Cropping the text out is not acceptable — it would cut the design unevenly per card and hide the real layout couples are choosing.

**Clean asset requirements (all four):** uniform aspect **800×1422** (matching three of today's files; Ivory Gold is re-exported tall, never stretched from 800×1000), sRGB, WebP, each ≤ ~220 KB, no baked names/dates/venues/hashtags, dominant colour = the named colourway (§12.4). Filenames, keys, and card names stay exactly as §12.1. If clean assets are not ready when the layout is built, the developer builds the section and reports it as **layout built, assets pending** — checker marks §12 acceptance failed on items 140–141, not passed on intention.

### 12.3 Placement and section order (supersedes §11.4 order/alternation)

The existing lower Designs section is **moved, not duplicated**: the four designs appear exactly once on the homepage, in the new showcase. The old position (between Guest Journey and Payment Secure) closes up with no gap.

**Signed-out order:** top nav (§11.7) → hero (§11.3, unchanged) → **Designs showcase (`#designs`, white)** → How It Works (`#how-it-works`, pale) → Guest Journey (white) → Payment Secure (**pale** — flipped from §11.4 so pale/white alternation never breaks) → Invitation finder band (`#open-invitation`, white) → FAQ (pale) → one closing CTA band (§11.4) → public footer (§11.8).

**Signed-in admin order:** hero → Weddings Coming Up (§11.6) → Designs showcase → then identical to signed-out. Marketing copy/photos byte-identical in both states (no cloaking); the showcase is server-rendered public content, fetches no wedding/guest/order data, and renders identically while auth is `checking` (zero layout shift when chrome resolves).

- The `#designs` anchor stays on the moved section, so footer `See the designs` and any `/#designs` link land on the showcase.
- The showcase section background is **white**, not pale emerald: a tinted band behind ivory/blush photos shifts how their colours read. Cards are white with the standard border/shadow (§8.5); the photo itself carries the colour.
- Section rhythm per §11.4 (72px desktop / 60px tablet / 48px phone), heading spacing uniform (eyebrow→H2 14px, H2→lede 14px, lede→cards 40px desktop / 32px phone).

### 12.4 Colour accuracy — "on point", measurable

- **Dominant colour per card:** Maroon = deep maroon (dark red) dominant; Ivory Gold = ivory/cream dominant with gold; Blush Rose = blush pink dominant; Midnight = midnight navy dominant with gold. A viewer naming the colour from the photo alone, without reading the card title, gets the card's name.
- **No colour shifting anywhere in the chain:** no CSS `filter`, `opacity`, `mix-blend-mode`, gradient/emerald overlay, or tinted frame over the photo; no hover effect that recolours it (hover = §8 lift/shadow only, photo pixels unchanged). The thin gold-soft border sits outside the photo edge, never over it.
- **Image delivery preserves colour:** optimizer quality **q=90** for showcase images (today's q=75 in `DesignGrid` is retired for these), correct `srcSet`/`sizes` per §12.5 so phones are not served a muddy upscale, sRGB end to end. Checker compares rendered card colours against the source files side by side (§12.7) — maroon must read maroon, blush must not read grey/beige, midnight must not read black, ivory must not read yellow/grey.
- **Colour chip per card** as a label aid under the photo, beside the name: a 14px round swatch (two-tone split for Ivory Gold) — Maroon `#641220`, Ivory `#F7F0DC` + Gold `#C9A227`, Blush Rose `#E3A6B0`, Midnight `#101E3C`. The chip supports the photo; it never substitutes for it, and if chip and photo disagree the photo is wrong (§12.2), not the chip.
- **Blurbs tell the truth about the photo** (one line each, colour-first): Maroon — "Deep maroon and gold — the classic meher look." · Ivory Gold — "Soft ivory with gold, light and elegant." · Blush Rose — "Blush pink roses for a gentle, romantic invitation." · Midnight — "Midnight blue and gold, calm and premium." (Maroon/Ivory blurbs updated in the shared content source so homepage, designs page, schema, and llms files stay identical, §10.5.)

### 12.5 Showcase layout and sizes — big enough to see properly

**Section head (centred):** eyebrow `Invitation Designs` → H2 `Four designs, <em>colours on point</em>` → lede `Maroon, Ivory Gold, Blush Rose or Midnight — see each design big and clear, in its true colours. Choose one, or bring your own design photo: we add each guest's name and the two scans.` Below the grid, centred: `See meher invitation designs` → `/meher-invitation-designs` (existing link, kept).

**Cards:** photo on top, then colour chip + name (serif, ~1.55rem), one-line blurb, and `Order this design` ghost button → `/order?design=<key>` (preselects that design, existing behaviour). **The whole photo is also a link to the same order URL** (aria-label `Order the Maroon design`, etc.), min tap area = the photo itself; button min-height 48px. No other text on the card — no names, dates, venues, prices.

**Photo frame — full design, never cropped:** today's `.design-arch` frame (`aspect-ratio: 4/4.6`, `object-fit: cover`, arch radius) crops the tall photos heavily and is retired for the showcase. New frame: `aspect-ratio: 800/1422`, `object-fit: contain`, radius 20px, photo fills the frame edge to edge when the clean uniform assets land. If an interim non-uniform file is ever shown, it letterboxes on white — never stretched, never cropped, never arch-masked. The same no-crop/no-filter rules apply to `DesignGrid` on `/meher-invitation-designs` (shared component, homepage uses the larger showcase sizing; the designs page keeps its grid but shows the same clean photos uncropped).

| Width | Grid | Card / photo width (target, checker measures) | Photo height |
|---|---|---|---|
| Phone 360px | 1 column, gap 28px, card max-width 400px centred, padding 14px | photo ≈ **292px** wide (≥285px) | ≈ 519px |
| Tablet 768px | 2×2, gap 24px, padding 16px | photo ≈ **320px** wide (≥310px) | ≈ 569px |
| Desktop 1280px | 4 across, gap 24px, showcase wrap max-width **1320px** (padding 24px), card padding 12px | photo ≈ **268px** wide (≥260px) | ≈ 476px |

- Phone is one big design at a time, full width — never 2-across thumbnails, never a carousel hiding three designs off-screen. Scrolling past four big photos is the point: each colour is seen properly.
- No card is ever narrower than the table at its width; if a breakpoint change is needed, columns give before photo width does. Grid breakpoints: 1 column <640px, 2 columns 640–1079px, 4 columns ≥1080px (existing `DesignGrid` breakpoints, with showcase wrap/padding above).
- Images reserve their aspect box (`width`/`height` attributes matching 800×1422) so loading causes zero CLS; `loading="lazy"` + `decoding="async"` (showcase sits below the hero; hero text stays LCP), `srcSet` 384w/640w/800w at q=90 with `sizes` matching the table (≈292px phone, ≈320px tablet, ≈268px desktop) so each width gets a sharp, colour-true file.
- Press/hover/focus per §8: smooth lift, visible focus ring on photo link and button, `prefers-reduced-motion` respected; no square hover layer (§8.1).

### 12.6 Public-safe and gate rules (unchanged, restated for this section)

- Signed-out homepage shows the four design photos and **zero** wedding data: no couple names, venues, dates, guest counts, or wedding cards in the showcase, its HTML, alt text, aria-labels, filenames, or network requests. Alt text stays colourway-only (`Maroon meher invitation design`, etc.). The showcase must not import or fetch wedding data — it renders from the shared `DESIGNS` content only, so the §9.8 data gate (zero weddings signed out, `GET /api/weddings` 401) is untouched.
- No `sample`, no `Admin`/`Sign in` wording, no price, no rating/count claims anywhere in the section (§11.5/§11.9 stand). Only `casuumad.com` shown as the address.
- Signed-in admin sees the identical showcase (plus Weddings Coming Up above it, §12.3); guest invitation pages are unchanged.

### 12.7 Acceptance checklist — addendum (Agency 3 checker; continues §11 numbering)

**Assets and colours**
140. [ ] The four served files at `/designs/design-maroon.webp`, `design-ivory-gold.webp`, `design-blush-rose.webp`, `design-midnight.webp` are clean design-only photos: no couple names, dates, venues, or hashtags baked into any image (checker opens each file full-size), uniform 800×1422, sRGB, ≤ ~220 KB each; filenames/keys unchanged, `/order?design=<key>` preselect still works for all four.
141. [ ] Colour truth, photo by photo: Maroon file is dominantly deep maroon (not emerald/green), Ivory Gold dominantly ivory+gold, Blush Rose dominantly blush pink, Midnight dominantly midnight navy+gold. Naming each colour from the photo alone matches its card name; card blurbs and colour chips (§12.4) agree with the photos.
142. [ ] No colour shifting in delivery: computed styles on showcase images show no `filter`/`opacity`/blend/overlay; optimizer requests use q=90 with the §12.5 `srcSet`/`sizes`; side-by-side screenshots of rendered cards vs source files at 360/768/1280 show the same maroon/ivory/blush/midnight (no grey blush, black midnight, yellow ivory, or green maroon), including on hover.

**Showcase on the homepage**
143. [ ] Signed-out `/`: showcase is the first section under the hero (order per §12.3), white background, `#designs` anchor lands on it; the four designs appear exactly once on the page (old lower section gone, no duplicate grid, no gap where it was); pale/white alternation unbroken down the whole page (Payment Secure now pale).
144. [ ] Signed-in admin `/`: hero → Weddings Coming Up → identical showcase → rest identical; `checking`/not-admin homepage shows the final showcase from first paint with zero layout shift when auth resolves; hero still has no arch art, badges, QR cards, or sign-in card (§11.2/§11.3 unbroken).
145. [ ] Full design visible, uncropped: every photo shows its complete design top to bottom (no `object-fit: cover` crop, no arch mask, no stretch) at 360/768/1280; frame aspect 800/1422; images load with zero CLS (reserved aspect box).
146. [ ] Sizes measured (computed px): phone 360px = 1 column, photo ≥285px wide; tablet 768px = 2×2, photo ≥310px wide; desktop 1280px = 4 across, photo ≥260px wide; card order Maroon · Ivory Gold · Blush Rose · Midnight at every width; name/blurb/chip/button present per card, button ≥48px.
147. [ ] Tap targets work: tapping each photo and each `Order this design` button opens `/order` with that design preselected; `See meher invitation designs` opens `/meher-invitation-designs`, where the same four clean photos show uncropped and colour-true; focus rings visible, press feedback smooth, reduced-motion respected.
148. [ ] No horizontal overflow at 360/768/1280 (`scrollWidth <= innerWidth`) signed-out and signed-in; full-page screenshots at the three widths eyeballed join by join (hero→showcase→How It Works especially) — the showcase reads as the page's visual centrepiece, not an afterthought, and no blank band or double border appears at any join.

**Public-safe / regression**
149. [ ] Zero wedding leak: signed-out homepage HTML, alt/aria text, and network log contain no couple names, venues, dates, or wedding data from the showcase; no weddings request fires; `GET /api/weddings` signed-out → 401, non-admin → 403 (§9.8); guest link flow unchanged.
150. [ ] Honesty sweep on the section and page: no `sample`, no `Admin`/`Sign in`, no price/rating/count, benefit lines exact where money is mentioned, only `casuumad.com` shown; visible copy, schema, and llms files identical for design names/blurbs; sitemap still five public URLs, robots/`noindex` unchanged.
151. [ ] Regression: §§5–11 checklists still pass as amended by §12.3 (gate, guest flow, door/payments, nav sizes, order flow incl. bring-your-own design photo, SEO pages, §8 smoothness); homepage HTML KB and image weight before/after recorded (§10.9); checker report separates **built**, **verified live**, **still pending** — with clean-asset state (§12.2) named explicitly, never claimed done on layout alone.

---

## 13. One main invitation photo — arch inset removed (2 Jan 2027)

User's words (photo of a guest invitation with the arch couple-photo inset circled, 2 Jan 2027): *"Remove that part. The photo of the groom and the bride should [be] the main photo and no under cut or extra background. There should be one background — the photo — and those two scans and the name if it's there, or the name placeholder."*

**Plain meaning:** the invitation is one photo, full-bleed, with the guest's name (or its placeholder) and their two private scans below it. There is no second photo inside the first, no arch cut-out, no frame or matte around a smaller photo, and no other background behind or around the photo. The groom & bride photo — or the design photo the couple brought — **is** the invitation photo, not a picture placed on top of one.

### 13.1 What this section supersedes

- **§6.1 is retired in full** (couple photo inset, arch shape, 30% / 4:5 sizing, white + emerald frame, inset fallbacks, permanent-four inset source). Nothing in §6.1 may be built or kept.
- **§6.2 stands** (one-tap WhatsApp photo + link, share-sheet flow, caption, fallbacks, honest limits) with every inset reference replaced by §13.6: the shared photo is main photo + strip, and there is no inset that can fail.
- **Checklist items 31–35 are retired** (they test the inset). Items 36–40 stand as amended by §13.6. Item 139's "couple inset" regression phrase is replaced by §13.9. §3's thumbnail description stands except the thumbnail photo is now the one main photo (§13.4) with no inset image inside it.
- Everything else stands: multi-wedding separation and cross-wedding rejection, guest name in the invitation and guest photo/phone never in it, two private scans per guest, Get paid hidden until Admin opens it, manual payment + Mark paid, benefit copy, English only, white/deep emerald, §8 smoothness, §§9–12 gate/nav/homepage/designs rules. The four house designs and their files are unchanged (§12.2 asset work is separate and still pending where noted).

### 13.2 The one-photo model — source precedence, no second layer ever

Every wedding has **one** main invitation photo, resolved the same way on every surface by one shared resolver (today's `weddingPhoto` already implements this order — reuse/rename it; the inset resolver `couplePhoto` is deleted from invitation rendering):

| Priority | Stored value | What shows |
|---|---|---|
| 1 | `design_photo_url` set | That photo is the main photo. |
| 2 | No design photo, `couple_photo_url` set | That groom & bride photo is the main photo. |
| 3 | Neither set | The fallback panel (§13.3): couple names, date, venue on one calm background. No empty frame, no silhouette, no photo icon. |

- **Both set = design photo only.** The couple photo is not rendered, previewed, downloaded, or shared as a second layer anywhere. It stays stored untouched as the priority-2 fallback — **no database deletion, no clearing, no migration** in this change. The `couple_photo_url` column, its storage bucket, and legacy API acceptance may remain; no UI uploads to it and no surface displays it while a design photo exists.
- **House/permanent four:** their design photo (`/designs/design-*.webp`) is the main photo, shown once, full frame. The old behaviour that drew the same file again as an arch inset inside itself is gone. Seed names/venues/dates/photo paths are not edited (§13.5 protects this in Admin).
- **Never another wedding's photo, never the guest's photo.** The guest's own photo and phone never appear in the main photo area, strip, thumbnail, download, or WhatsApp photo — guest name only, as always (§0).
- One `<img>` for the main photo per invitation surface, alt text `[bride] and [groom] invitation photo`. No decorative duplicate image of the same file on the same card.

### 13.3 Guest invitation card — composition and frame behaviour

The guest page (`/invite/<token>`) invitation card contains exactly these, top to bottom, nothing else inside the card:

1. **Main photo**, full width of the card, edge to edge.
2. **Strip** (deep emerald, as today) directly under the photo — the photo's bottom edge meets the strip with no gap, border, arch overlap, or shadow layer between them:
   - Guest name line: `Dear [guest name]`, or the placeholder `Dear your name, you're invited` while blank.
   - **One small date/venue line** (guests need when and where; the route detail stays in its own section below the card): e.g. `12 September 2027, 4:00 pm · Safaari Grand Wedding Hall`. Venue missing → date only, no trailing dot. Date missing/invalid → `Date to be announced` plus venue if present. This is the only date/venue line inside the card.
   - **The two private scans side by side**, equal size, white quiet zone preserved, labelled exactly `1 · Door pass` and `2 · Get paid` (`2 · Get paid · Secure` while Get paid is closed, as today).
   - Guest code as one small muted line under the scans (`Code: XXXX`) — door fallback if a scan cannot be read. It appears on the guest page only, never in the thumbnail or composite.

**Frame (identical rule on guest card, Admin thumbnail, Admin preview, and composite — what Admin sees is exactly what the guest receives):**

- **Aspect 9:16 portrait** (the design photos' own shape, §12.2), reserved before load so the strip never jumps. Guest card max-width **500px**, centred; at 360px the card is full width inside page padding (main photo ≈328×583px), no horizontal scroll.
- Photo **fills the frame**: `object-fit: cover`, `object-position: 50% 50%`. No letterbox bars, no white/pale matte, no blurred-fill background, no gradient or emerald overlay, no filter/recolour, no text, logo, badge, or scan drawn over the photo, no arch mask, no inner border/outline/shadow. The photo is the one background. Card outer corners may keep the standard radius with `overflow: hidden`; the photo's bottom corners are square against the strip.
- Centre-crop is the only crop. A portrait photo shows essentially whole; a landscape or square upload is centre-trimmed by the tall frame — Admin's preview (§13.5) shows this exact crop before anything is sent, and the upload helper says so plainly.
- **Loading:** the reserved 9:16 frame shows the pale skeleton background only — no inset-shaped placeholder, no spinner over the photo. Guest main photo loads eager (it is the page's main content); Admin thumbnails stay lazy.
- **Photo fails to load on screen:** the frame swaps to the fallback panel (below), strip and scans unchanged, no broken-image icon, no error banner for the guest.
- **Fallback panel (no photo, or photo failed):** same 9:16 frame, one background (pale emerald-to-white, as today's `.invite-fallback`), centred: groom & bride names in serif, then date, then venue. No empty arch/frame outline inside it.
- **Name line behaviour:** wraps to at most two lines on screen, never truncated with an ellipsis; long names shrink before they clip. Strip text is white on deep emerald (contrast as today); scan labels 600 weight, never smaller than 0.85rem on the guest card.
- Guest scans are images, not buttons (no dead tap target). Share / Download / How to get there buttons below the card are unchanged and all work (§13.6).

### 13.4 Every surface shows the same one photo

| Surface | Main photo treatment |
|---|---|
| Guest invitation card | §13.3 frame + strip. |
| Admin "Invitations made" thumbnail (every guest row) | Same 9:16 main photo, same centre crop, above the existing thumbnail strip (`Dear …` + both scans, tap scan to enlarge — unchanged). Thumbnail width **150px** desktop, **190px** centred on phone (taller frame than today's 4:3, so width gives a little). One photo image per thumbnail; the strip is part of the thumbnail, not a second photo. |
| Admin "Just made" rows | No thumbnail (as today); their WhatsApp/Download actions produce the §13.6 composite with the same main photo. |
| Download PNG (Admin per guest + guest page) | §13.6 composite. |
| WhatsApp photo + link (Admin + guest share) | The same §13.6 composite file, §6.2 flow. |
| Admin main-photo preview (§13.5) | The exact 9:16 crop guests will see. No fake scans or guest name drawn on the preview. |
| Wedding browsing cards + detail modal (homepage Weddings Coming Up, `/invitations`) | Same main-photo **source**, one photo only, never an inset. Their existing card crop may stay (browsing preview, not the invitation itself); the photo shown must be the §13.2 winner for that wedding. |
| Homepage designs showcase, `/meher-invitation-designs`, order design preview | Unchanged (§12). These show design photos, not a guest invitation; no strip, no scans, no inset added. |

Consistency rule: for one wedding, guest card, every Admin thumbnail, preview, download, and WhatsApp photo all show the identical main photo with the identical crop. Two guests of one wedding differ only in Dear-name, scans, code, and link. Changing the main photo updates all of these for that wedding only; already-sent WhatsApp/downloaded files do not change.

### 13.5 Admin — one clear main-photo upload, inset card and warnings deleted

**Deleted, not hidden** (developer proves by grep, checker repeats it):

- The `Attach groom & bride photo` card (`#couple-photo`) after "Invitations made", including its arch preview, its red no-photo error, and its upload input.
- The Add-invitations warning (`No groom & bride photo attached yet…`) and its scroll-to-card button. Making invitations never warns about a photo; invitations work with or without one.
- The post-share warning (`This invitation photo has no couple photo inside…`).
- The wedding-settings second upload (`Couple photo` input + `…appear inside every invitation photo…` helper) **and** the settings `Design photo (you bring it)` input — both are replaced by the single upload below. No screen offers two photo uploads for one wedding.
- Inset code and copy: `.couple-inset`, `.invite-thumb-inset`, canvas `archPath`, `onInsetError` / `INSET_ERROR_LINE` / `insetFailed` branches, and the strings `Attach groom`, `appears inside`, `shown inside`, `no couple photo inside` anywhere in UI or messages. (The CSS `inset` property and unrelated arch artwork elsewhere are not banned; the grep targets the inset feature.)

**The one upload — a single card where the Attach card was** (after "Invitations made", before wedding details), so it is findable without digging in settings:

- Heading: `Main invitation photo`
- Line: `One photo for every invitation for [groom] & [bride] — the groom and bride photo, or your design photo. It is the only photo on the invitation, above each guest's name and two scans.`
- **Preview:** the current main photo in the exact 9:16 frame, max-width 220px, centred; or the §13.3 fallback panel (names/date/venue) when there is no photo. Preview is not a button.
- **State line (calm, never a red error):**
  - Photo present (either source): `This photo is on every invitation for this wedding now.`
  - No photo: `No main photo yet. Invitations show [groom] & [bride]'s names until you upload one.`
- **Upload control (real Admin-added weddings):** label `Upload main photo`, or `Change main photo` when one is present. Helper under it: `Portrait photo works best. Keep the groom and bride in the centre — the invitation frame is tall and the edges may be trimmed. JPG, PNG or WebP.`
  - The upload writes **`design_photo_url`** (design-photos bucket) so the new photo always wins §13.2 precedence and becomes the main photo immediately, whatever was stored before. The old `couple_photo_url` value is left stored and untouched.
  - Success only after the save is verified (existing honest-save rule): `Main photo saved — every invitation for this wedding now shows this photo.` Preview, thumbnails, and guest pages then show it; refresh keeps it.
  - Uploaded but save failed: `Photo uploaded but NOT saved. Please try again.` Upload failed: existing plain failure line. While uploading: input disabled + `Uploading photo…`, no double submit.
  - No remove/delete-photo button is added (none exists today; changing the photo is the supported action — no half-working control).
- **House/permanent four:** preview + state line + `This design photo is the main invitation photo for this wedding.` and **no upload input or button** — house designs stay unchanged and their exact-seed matching cannot be broken by a photo edit. The gated Admin API may flag permanent rows for this; public and guest payloads gain no seed data (§9.8 stands). A real same-name wedding that is not the exact permanent row keeps its upload.
- **Create/order flows:** bringing a design photo at order/creation already sets `design_photo_url`, which is the main photo — no second couple-photo step is added anywhere. Copy in those flows must not promise a photo "inside" the invitation.

### 13.6 Composite photo — download and WhatsApp (dimensions and behaviour)

One builder for Admin download, guest download, Admin WhatsApp, and guest share — the file is identical whoever makes it for that guest.

- **Canvas: 900 × 2030px PNG.** Main photo area **900 × 1600** (9:16, §13.3 frame), strip **900 × 430** below it. (Today's 900×1100 main area grows to match the frame; strip height and layout are unchanged.)
- **Main area:** the §13.2 main photo drawn cover, centred, filling 0,0–900,1600 edge to edge. Nothing drawn over it: no inset, arch, frame, matte, shadow, overlay, text, or logo. No photo / photo load failure → the fallback panel drawn in the same rectangle (names, date, venue centred on the pale background).
- **Strip (y 1600–2030, deep emerald `#07331d`), layout as today shifted down:** `CASUUMAD` eyebrow, Dear-name line (shrink-to-fit within 820px, minimum 26px, never ellipsised, never clipped at the edges), one small date · venue line (shrink/wrap within 820px, same missing-value rules as §13.3), two scans **220 × 220px** side by side with white quiet zones, labels `1 · Door pass` / `2 · Get paid` (`· Secure` while closed) under them. No guest code, phone, or guest photo in the file.
- **Scans are non-negotiable:** if either scan cannot be drawn, no file is produced and the existing plain scan error shows — never download/share an invitation with a missing or wrong scan. Each guest's scans come from that guest's own token only.
- **Main-photo load failure is not silent and does not block:** the file is still made with the fallback panel + name + both scans, and Admin/guest sees: `The main photo could not be added this time. Your invitation and scans are ready — try again for the full photo.` A wedding with no photo at all uses the fallback panel by design and shows **no** warning.
- **WhatsApp flow (§6.2) unchanged:** `WhatsApp photo + link` primary per guest with its helper line; `Making photo…` busy state; share sheet carries the composite PNG + caption with the full personal link; gallery/file picker never opens; cancel is quiet and nothing is marked sent; no-file-share fallback downloads the photo, opens WhatsApp with the caption written, and shows the existing plain attach instruction. Guest-page Share/Download behave the same way with their existing labels.
- Filename unchanged: `invitation-[guest name or blank]-[groom]-[bride].png`. Target under ~2 MB (§6.2); checker records the real size — scans are never shrunk or blurred to hit a size target.

### 13.7 States summary

| State | Guest card | Admin thumbnail / preview | Download / WhatsApp file |
|---|---|---|---|
| Design photo set | Design photo, full frame | Same photo, same crop | Same photo, 900×1600 |
| Only couple photo set | Groom & bride photo, full frame | Same | Same |
| Both set | Design photo only | Design photo only | Design photo only |
| Neither set | Fallback panel + strip | Fallback panel + strip / preview | Fallback panel + strip, no warning |
| Photo URL broken | Fallback panel, no banner | Fallback panel | Fallback panel + main-photo message (§13.6) |
| Blank guest | `Dear your name, you're invited` | Same placeholder in strip | Same placeholder baked in |
| Named guest | `Dear [name]` | Same | Same |
| Get paid closed | `2 · Get paid · Secure` | Thumbnail label `2 · Get paid` (Admin view, as today) | `2 · Get paid · Secure` |

### 13.8 No dead buttons, accessibility, responsive

- Every control this section touches works or is absent: upload input (real weddings only), WhatsApp photo + link, WhatsApp link only, Copy link, Download photo, Open invitation, scan enlarge, guest Share/Download/route. No disabled-forever button, no button that scrolls to a deleted card, no preview that looks tappable but does nothing.
- Upload label is programmatically tied to its input; focus rings visible (§8.6); tap targets ≥44px; strip contrast unchanged; `prefers-reduced-motion` respected for any transition on photo change (a plain swap is fine — no arch/inset animation returns).
- No horizontal overflow at 360/768/1280 on guest page or Admin; thumbnail + actions stack as today on phone; long guest names, long venue names, and blank invitations do not break the strip at 360px.

### 13.9 Acceptance checklist — addendum (Agency 3 checker; continues §12 numbering)

**One photo, no inset**
152. [ ] Guest invitation (360px + desktop): exactly one main photo, full-bleed 9:16, no arch inset, no second photo, no frame/matte/letterbox/blurred background, no overlay or text over the photo; strip directly below with Dear-name or `Dear your name, you're invited`, one small date · venue line, both labelled scans, and the small code line — nothing else inside the card.
153. [ ] Precedence proven with test weddings: design-only → design photo; couple-only → groom & bride photo; both set → design photo only (couple photo nowhere on guest card, thumbnail, preview, download, or WhatsApp file); neither → fallback panel with names/date/venue, no empty frame. Stored `couple_photo_url` values are unchanged after the build (no deletion/clearing).
154. [ ] House four: each shows its own design photo once, full frame, no duplicate inset of the same file; designs/files unchanged; no wedding duplicated or lost.
155. [ ] Guest photo and phone appear nowhere in the main photo, strip, thumbnail, downloaded PNG, or WhatsApp photo; guest name (or placeholder) is the only guest detail baked in.

**Consistency across surfaces**
156. [ ] Same wedding side by side — guest card, Admin thumbnail, Admin preview, downloaded PNG, WhatsApp-received photo: identical main photo and identical centre crop on all five; two guests differ only in Dear-name, scans, code, and link (compare scans enlarged).
157. [ ] Admin thumbnail: 9:16 main photo (150px desktop / 190px phone) + Dear strip + both scans; tap-scan enlarge still works; list, search, filters, counts, and refresh persistence (§7) unbroken; wedding browsing cards/modal show the same main-photo source with no inset.
158. [ ] Composite file measured: PNG 900×2030, main area 900×1600 with nothing drawn over the photo, strip 430px with eyebrow, Dear line, one date · venue line, two 220px scans with correct labels (`· Secure` when Get paid closed); long guest/venue names fit without clipping or ellipsis; file size recorded.

**Admin one upload, dead code gone**
159. [ ] Admin shows one `Main invitation photo` card with §13.5 heading/line/preview/state line and exactly one upload control (`Upload main photo` / `Change main photo` + portrait helper); settings has no second photo upload; the Attach card, Add-invitations photo warning, and post-share no-couple warning are absent in every state (photo present, couple-only, no photo).
160. [ ] Upload a new main photo on a real wedding: success message only after verified save; preview, thumbnails, guest page, and a fresh download all show the new photo; refresh keeps it; other weddings untouched; already-sent files unchanged. Failed save shows `Photo uploaded but NOT saved…` and the old photo stays.
161. [ ] House wedding selected in Admin: preview + `This design photo is the main invitation photo for this wedding.`, no upload input/button; permanent four still exactly once each everywhere after visiting Admin.
162. [ ] Dead-code grep: no `.couple-inset` / `.invite-thumb-inset` / canvas `archPath` / `onInsetError` / `INSET_ERROR_LINE` / `#couple-photo`, and none of `Attach groom`, `appears inside`, `shown inside`, `no couple photo inside` in UI strings; no `display:none` or commented-out inset/Attach card ships.

**Download / WhatsApp behaviour**
163. [ ] Real phone: `WhatsApp photo + link` → `Making photo…` → share sheet with the one-photo composite + caption containing the full personal link → WhatsApp receives photo and link together; gallery never opens; cancel is quiet, nothing marked sent; desktop fallback downloads + opens WhatsApp with caption + plain attach instruction (§6.2).
164. [ ] Broken main-photo URL: guest card and thumbnail show the fallback panel (no broken icon, scans intact); download/share still produce the file with fallback panel + both scans and show the §13.6 main-photo message. No-photo wedding produces the same file with no warning. Missing scan still fails loudly with no file.
165. [ ] Blank and named guests, Get paid open and closed: placeholder/name and `2 · Get paid` / `2 · Get paid · Secure` correct on guest card and in the file; door check-in with scan 1 and the Get paid flow work exactly as before.

**Regression**
166. [ ] No horizontal overflow at 360/768/1280 on guest page and Admin (signed-in); focus rings and ≥44px targets; reduced-motion respected; §§5–12 checklists still pass as amended by §13.1 (gate, hidden Admin, nav sizes, homepage designs, door/payments, order flow, SEO pages, §8 smoothness); checker report separates **built**, **verified live**, **still pending**, with guest-card, Admin-thumbnail, preview, and downloaded-PNG screenshots of the same wedding attached.

---

## 14. No green bottom strip — name, date and two scans over the photo's bottom (2 Jan 2027)

User's words (2 Jan 2027, 20:22 EAT): *"Now i want you to remove the green background of the buttom the scans and those things will be over the photi on its bottom"*

**Plain meaning:** the solid green block under the photo is gone. The invitation is the one main photo (§13) and nothing below it; the guest's Dear-name (or its placeholder), the date · venue line, and their two private scans sit **over the bottom of the photo itself**. There is no green rectangle, no second background, and no extra height added under the photo — the photo is the whole invitation, top to bottom.

### 14.1 What this section supersedes

- **§13.3's strip is retired:** no `.strip` block under the guest photo, no deep-emerald background, no strip padding adding height. The guest card is exactly the 9:16 main photo with the §14.3 overlay on its bottom, nothing else inside the card.
- **§13.4's thumbnail strip is retired:** the Admin thumbnail is the 9:16 main photo with the same overlay (§14.4); there is no `.invite-thumb-strip` block under it.
- **§13.6's canvas is retired in part:** composite is **900 × 1600** (the photo alone), not 900 × 2030. The 430px strip, its `#07331d` fill, and the `CASUUMAD` eyebrow drawn in it are deleted; name/date/scans are drawn over the photo's bottom per §14.5. Everything else in §13.6 stands (one builder, scans non-negotiable, main-photo failure message, filename, §6.2 WhatsApp flow).
- **§13.5 copy amended:** the main-photo card line now reads `One photo for every invitation for [groom] & [bride] — the groom and bride photo, or your design photo. It is the only photo on the invitation, with each guest's name and two scans over its bottom.` The upload helper now reads `Portrait photo works best. Keep the groom and bride in the upper half — each guest's name and two scans sit over the bottom of the photo, and the edges may be trimmed. JPG, PNG or WebP.` Preview treatment changes per §14.4.
- **§13.7 states table stands** with "strip" read as "§14.3 overlay" everywhere; the fallback panel now carries the overlay too (§14.6).
- **Checklist items 152, 156, 157, 158 and 165 are amended** by §14.8 (items 167+); their strip/canvas assertions no longer apply. All other §§5–13 items stand as amended before: one-photo precedence (§13.2, no inset ever returns), multi-wedding separation, guest name only in the invitation (guest photo/phone never), two private scans per guest, Get paid hidden until Admin opens it, benefit copy, English only, white/deep emerald site chrome, §8 smoothness, §§9–12 gate/nav/homepage/designs.
- **Public copy sweep:** visitor-facing strings that promise a "bottom strip" (designs/SEO/FAQ copy describing how invitations are made) are reworded to the truth, e.g. `We add each guest's name and the two scans, Door and Get paid, over the bottom of the photo.` Meaning, benefit lines, and schema/llms parity (§11.9) are kept; no other copy change rides along.

### 14.2 The overlay rule — over the photo, never a block under it

- **One frame, one height.** Every invitation surface is the single 9:16 main-photo frame (§13.2 source, `object-fit: cover`, `object-position: 50% 50%`, centre crop — all unchanged). Removing the strip removes its height: guest card, Admin thumbnail, preview and composite are each exactly as tall as the 9:16 photo, no more.
- **Bottom-anchored, compact.** The overlay content (Dear-name, date · venue, scan row, labels) is anchored to the photo's bottom edge and grows upward only as far as its content needs (§14.3). Normal single-line content occupies the bottom **≈28% of the photo height**; the couple's faces in the upper half are never covered by content. No content is centred vertically, nothing floats mid-photo.
- **No solid background of any colour.** No emerald/green block, no white/black panel, no rounded card behind the text, no border-top line, no hard-edged rectangle, no backdrop-blur panel. The photo shows through everywhere except the two white scan cards (§14.3), which are the only solid elements in the overlay.
- **Readability comes from a soft gradient + shadow, specified exactly** (white text must survive a white/ivory design bottom, a bright dress, or a busy hall photo — shadow alone cannot do that):
  - One linear gradient over the photo's lower portion: fully transparent at **55% of photo height**, deepening smoothly to `rgba(3, 32, 20, 0.78)` at the bottom edge (a translucent near-black emerald — the photo still visibly shows through it; it is a shade, not a background). The fade spans at least 18% of photo height with no visible top edge or banding step. It is always on, on every photo — never switched by detecting photo brightness, so every guest's invitation looks the same.
  - Overlay text is white with a soft shadow (`0 1px 8px rgba(0,0,0,.55)` plus a tight `0 0 2px rgba(0,0,0,.45)`), identical on screen and in the composite. No text outline/stroke, no glow.
  - The gradient is part of the invitation image itself: it is baked into the downloadable PNG and WhatsApp photo exactly as on screen (§14.5), never a screen-only effect the file lacks.
- **Identical proportions on every surface.** All overlay sizes are defined as **% of invitation width W** (§14.3 table) and scale linearly: guest card, Admin thumbnail, Admin preview, downloadable PNG and WhatsApp file are the same composition at different sizes. On screen this is implemented with container-relative sizing (e.g. `container-type: inline-size` + `cqw` units, or equivalent) so a 328px phone card and a 500px desktop card are true scale copies, not breakpoint redesigns. The only permitted surface differences are the ones that exist today: thumbnail scan labels are short (`1 · Door` / `2 · Get paid`), guest/composite labels are full (§14.3), and the guest code line leaves the card (§14.3).
- **Nothing else over the photo:** no logo, eyebrow, badge, watermark, arch, frame, or second photo returns. The `CASUUMAD` eyebrow from the old strip is not redrawn over the photo.

### 14.3 Guest invitation card — exact overlay layout

The card is the 9:16 photo (max-width **500px**, centred, standard card radius + `overflow: hidden` on all four corners now that no strip squares the bottom) with this overlay, top to bottom, centred, side padding **4.5% of W**:

| Element | Size (% of W) | At 360px phone (W≈328) | At 768/desktop (W=500) | Composite (W=900) |
|---|---|---|---|---|
| Dear-name line | font **6.4%**, serif bold, line-height 1.18 | ≈21px | 32px | ≈58px |
| Gap | 0.9% | ≈3px | 5px | 8px |
| Date · venue line | font **4.3%**, regular, line-height 1.25 | ≈14px | 21px | ≈39px |
| Gap | 2.2% | ≈7px | 11px | 20px |
| Each scan card (white, outer) | **26.7%** square, radius 1.8%, padding 1.1% | ≈88px | 133px | 240px |
| Scan image inside card | **24.4%** square | ≈80px | 122px | 220px |
| Gap between the two cards | 6.7% | ≈22px | 33px | 60px |
| Gap card → label | 1.1% | ≈4px | 6px | 10px |
| Scan labels | font **3.9%**, weight 600–700 | ≈13px | 19px | ≈35px |
| Bottom padding (labels → photo edge) | 4% | ≈13px | 20px | 36px |

Normal single-line overlay height ≈ **52% of W ≈ 28% of photo height** (≈171px on a 360px phone, ≈472px of the 1600px composite). The scan row plus labels are fixed to the bottom (bottom padding never changes); the name/date block sits directly above the scans and is the only part that can grow (§14.7).

- **Dear-name:** `Dear [guest name]` once saved; placeholder `Dear your name, you're invited` while blank — exact strings unchanged from §13.3. The saved name on the photo is the database name (refresh-proof, §7/§13 behaviour unchanged); the placeholder is never replaced by a typed-but-unsaved name.
- **Date · venue:** one line, same content and missing-value rules as §13.3 (`12 September 2027, 4:00 pm · Safaari Grand Wedding Hall`; venue missing → date only; date missing → `Date to be announced` + venue if present). It is the only date/venue line on the invitation.
- **Scan cards:** each scan sits on its own **white rounded card** with the QR's white quiet zone fully inside the card — the card padding (1.1% of W) plus the QR's generated 4-module margin guarantee the quiet zone stays white against any photo and after WhatsApp compression; the card radius never clips a QR module. Soft shadow under each card (`0 2px 10px rgba(0,0,0,.35)` scaled) so the cards lift off the photo. Labels centred under their cards, white, exactly `1 · Door pass` and `2 · Get paid` (`2 · Get paid · Secure` while Get paid is closed, as today). Guest scans remain images, not buttons (no dead tap target); while scans load, two white placeholder cards of identical size hold the space (no layout shift, no green placeholder).
- **Guest code leaves the card:** `Code: XXXX` moves to one small muted centred line **below the card**, above the Share/Download buttons — still visible as the door fallback, no longer over the photo, and still never in the thumbnail or composite. This keeps the overlay identical across surfaces.
- **Below the card, unchanged:** Share / Download / How to get there buttons, route section, countdown, details form, Get paid flow — all exactly as today. The page simply gets shorter by the old strip height.
- Loading: reserved 9:16 frame with pale skeleton; overlay text/cards render over the skeleton in final position so nothing jumps when the photo fades in. Photo fails → fallback panel with overlay (§14.6), no broken icon, no guest-facing error banner.

### 14.4 Admin thumbnail and main-photo preview

- **Thumbnail** (every guest row in "Invitations made"): the same 9:16 photo + same §14.3 overlay at the same % proportions, short labels `1 · Door` / `2 · Get paid` (as today), tap-a-scan-to-enlarge unchanged (the whole white scan card is the tap target, focus ring visible, aria-labels unchanged). Because the strip height is gone, the thumbnail **widens to stay legible**: **180px** desktop (320px tall; Dear ≈12px, scan image ≈44px) and **220px centred** on phone ≤560px (391px tall; Dear ≈14px, scan image ≈54px) — roughly today's total thumbnail height, now all photo. The thumbnail is an identification preview, not a scanning surface: the guest's name also appears in the row text, and enlarge remains the way to see a scan big. Row layout, search, filters, counts, actions and refresh persistence (§7) are unchanged; rows must not overflow at 360px.
- **"Just made" rows:** still no thumbnail (as today); their WhatsApp/Download produce the §14.5 composite.
- **Main-photo preview** (§13.5 card): max-width **240px**, the exact 9:16 crop **with the overlay shown** so Admin can see what the bottom of their photo will carry before sending: placeholder Dear-name (`Dear your name, you're invited`), the wedding's real date · venue line, and two **blank white placeholder cards** with the full labels — no fake QR pattern that could be mistaken for or scanned as a real scan, no real guest's name or scans. Preview is not a button. House four: same preview, still no upload control (§13.5 stands).
- **Wedding browsing cards/modal, homepage designs showcase, order design preview:** unchanged (§13.4) — these show the main/design photo without the guest overlay; no name/scans/gradient are added to them. The overlay belongs only to a guest's personal invitation (card, thumbnail, preview mock, file).

### 14.5 Composite photo — download and WhatsApp (identical file)

One builder for Admin download, guest download, Admin WhatsApp and guest share, as today — the file is identical whoever makes it for that guest, and identical in composition to the guest card and thumbnail.

- **Canvas: 900 × 1600px PNG** (9:16, the photo alone). No strip is appended; nothing is drawn below the photo because there is no below.
- **Draw order:** (1) main photo cover + centre crop filling 0,0–900,1600 edge to edge (or fallback panel, §14.6); (2) the §14.2 gradient (transparent at y=880, `rgba(3,32,20,0.78)` at y=1600); (3) Dear-name and date · venue in white with the §14.2 shadow at the §14.3 sizes (Dear ≈58px bold serif, date · venue ≈39px, side margin 40px, text width 820px); (4) two white rounded scan cards 240×240px (radius 16px, soft shadow), scan images 220×220px centred in them, cards at x=180 and x=480 (60px gap, row centred); (5) labels ≈35px bold white with shadow under the cards, `1 · Door pass` / `2 · Get paid` (`· Secure` while closed), bottom padding 36px. No eyebrow, no guest code, no guest phone/photo in the file.
- **Scans are non-negotiable** (§13.6 stands): either scan undrawable → no file, existing plain scan error; each guest's scans from their own token only; two guests' files differ only in Dear-name and scans.
- **Main-photo failure** (§13.6 stands): file still made with fallback panel + overlay + both scans, and the existing `The main photo could not be added this time…` line shows; a wedding with no photo uses the fallback by design with no warning.
- **WhatsApp flow** (§6.2 stands unchanged): `WhatsApp photo + link` primary, `Making photo…` busy state, share sheet with PNG + caption containing the full personal link, gallery never opens, cancel quiet, desktop fallback as today. Filename unchanged. The shorter canvas should reduce file size; checker records the real size against the ~2 MB target, and scans are never shrunk or blurred to hit it.

### 14.6 Fallback (no photo, or photo failed) — intentional, same overlay

- Same 9:16 frame, same pale emerald-to-white panel (§13.3), couple names in serif + date + venue — but the names block is centred in the **upper 55%** of the frame so it never collides with the overlay.
- The **identical overlay** (gradient, white Dear-name/date, white scan cards + labels) sits over the panel's bottom exactly as over a photo. The gradient over the pale panel reads as a deliberate deep-emerald fade grounding the scans — not a missing-photo error, no empty frame, no silhouette, no photo icon, no warning line for the guest.
- Identical on guest card, thumbnail, preview and composite. A broken photo URL behaves the same on screen; in the file it additionally triggers the §13.6 main-photo message (§14.5).

### 14.7 Long names, long venues, wrapping — grow up, never clip

- Dear-name wraps to at most **two lines**, date · venue to at most **two lines**; never truncated, never ellipsised, never clipped at the photo edges, on any surface. A single unbroken long word breaks by character rather than overflowing (existing composite wrap behaviour is reused, not reinvented).
- Growth order: (1) wrap at full §14.3 sizes — the name/date block grows **upward** over the gradient, scan row and bottom padding stay fixed; (2) only if the wrapped block would push total overlay content past **36% of photo height**, shrink Dear and date fonts proportionally (composite floors: Dear 42px, date 30px; screen floors are the same % of W) until it fits. Server caps (120-char name, 200-char venue) fit inside these rules as they did in the strip.
- The gradient does not move or deepen for long text — its 55% start already sits above the tallest permitted overlay. Faces in the upper half stay uncovered even in the two-line worst case.
- Placeholder vs saved name, Get paid open vs closed (`· Secure`), and blank-vs-named guests behave exactly as §13.7; only their position (over the photo) changes.

### 14.8 Dead code, accessibility, responsive

- **Deleted, not hidden** (developer proves by grep, checker repeats it): the guest `.strip` block and its green gradient background, `.invite-thumb-strip` and its green gradient, the canvas strip fill (`fillRect` strip / `#07331d` strip background) and strip-height canvas math, the composite `CASUUMAD` eyebrow, and any `bottom strip` wording in visitor-facing strings (§14.1). Overlay classes replace them (e.g. `.invite-overlay`); no `display:none` or commented-out strip ships. Site chrome keeps its emerald (nav, buttons, footer) — only the invitation's green block is removed.
- Overlay text is real text on screen (selectable, screen-reader readable in DOM order: Dear-name, date · venue, scan labels with existing alt text); the gradient and shadows are decorative. Contrast of white overlay text is judged against the gradient's darkest stop, not the raw photo.
- No horizontal overflow at **360 / 768 / 1280** on guest page or Admin; guest card W≈328px at 360 (overlay per §14.3 table), W=500px at 768 and 1280; Admin thumbnail 220px phone / 180px at 768+. Focus rings and ≥44px targets stand (thumbnail scan cards at 220px wide are ≈59px targets); `prefers-reduced-motion` respected; no layout shift when photo or scans load.

### 14.9 Acceptance checklist — addendum (Agency 3 checker; continues §13 numbering)

**No green block, overlay over the photo**
167. [ ] Guest invitation at 360/768/1280: card is exactly the 9:16 main photo — no green (or any solid) block below it, no strip height, no border line at the photo's bottom; Dear-name or `Dear your name, you're invited`, one date · venue line, both labelled white scan cards sit over the photo's bottom; `Code: XXXX` appears below the card, not over the photo; nothing else inside the card.
168. [ ] Readability proven on the hardest photos: ivory/white-bottom design, bright dress photo, busy hall photo, and each house design — white Dear-name, date · venue and both labels are clearly readable; gradient has no visible top edge or hard band, photo visibly shows through it, no solid panel behind text, no text outline; faces in the upper half uncovered.
169. [ ] Measured proportions match §14.3 at W≈328 (360px), W=500 (768/1280) and in the composite: Dear/date/label font sizes, 26.7% scan cards with white quiet zones unclipped by the radius, bottom padding 4% of W, single-line overlay ≈28% of photo height; guest card is a true scale copy at both widths (no breakpoint redesign).

**Same invitation on every surface**
170. [ ] Same wedding side by side — guest card, Admin thumbnail, Admin preview, downloaded PNG, WhatsApp-received photo: identical photo, identical centre crop, identical overlay composition and gradient; preview shows placeholder name + blank white cards (no fake/scannable QR, no real guest data); two guests differ only in Dear-name, scans and link (compare scans enlarged).
171. [ ] Admin thumbnail: 180px desktop / 220px phone, photo-only height (no strip), overlay with short labels `1 · Door` / `2 · Get paid`, tap-scan enlarge works with focus ring; list/search/filters/counts/refresh persistence (§7) unbroken; browsing cards/modal and homepage designs show no guest overlay.
172. [ ] Composite file measured: PNG **900×1600**, photo edge to edge, gradient transparent at 55% height deepening to `rgba(3,32,20,0.78)` at the bottom, Dear/date/labels white with soft shadow at §14.3 sizes, two 240px white cards with 220px scans and correct labels (`· Secure` when Get paid closed), no eyebrow/code/phone/guest photo; file size recorded.

**States and edge cases**
173. [ ] Blank guest shows the placeholder and named guest shows `Dear [name]` over the photo on card, thumbnail and file; saved name survives refresh on the photo; Get paid open/closed label correct everywhere; door check-in with scan 1 from the guest card and from the downloaded/WhatsApp photo both scan successfully at arm's length, Get paid flow unchanged.
174. [ ] Long guest name and long venue (near server caps): Dear and date · venue wrap to ≤2 lines each, grow upward, shrink only past the 36%-of-height cap, never ellipsis/clip/overflow at 360px or in the file; scan row and bottom padding do not move.
175. [ ] No-photo wedding and broken-photo-URL wedding: fallback panel with names in the upper 55% and the identical overlay over its bottom on card, thumbnail, preview and file — intentional look, no broken icon, no empty frame; broken URL additionally shows the §13.6 main-photo message for download/share, no-photo shows no warning; missing scan still fails loudly with no file.
176. [ ] Real phone: `WhatsApp photo + link` → `Making photo…` → share sheet with the 900×1600 overlay composite + caption with the full personal link → WhatsApp receives photo and link together, scans readable after WhatsApp compression; gallery never opens; cancel quiet, nothing marked sent; desktop fallback unchanged (§6.2).

**Dead code and regression**
177. [ ] Dead-code grep: no guest `.strip` / `.invite-thumb-strip` green backgrounds, no canvas strip fill or 2030px canvas math, no composite eyebrow, no `bottom strip` in visitor-facing strings; no `display:none`/commented-out strip ships; Admin main-photo card shows the §14.1 line/helper and §14.4 preview.
178. [ ] No horizontal overflow at 360/768/1280 on guest page and Admin (signed-in); overlay text is real selectable text; focus rings, ≥44px targets, reduced-motion respected; §§5–13 checklists still pass as amended by §14.1 (one-photo precedence, no inset, gate, hidden Admin, nav, homepage designs, door/payments, order flow, SEO pages, §8 smoothness); checker report separates **built**, **verified live**, **still pending**, with guest-card (360 + desktop), Admin-thumbnail, preview and downloaded-PNG screenshots of the same wedding — including one bright/ivory-bottom photo — attached.
