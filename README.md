# Meher Invitations — Next.js + Supabase + Vercel

Somali meher wedding invitation platform. Multi-wedding, each wedding separate.
Guests get a photo invitation with two scans: **1 · Door pass**, **2 · Get paid**.
Payment secure. No one leaves until paid. No one leaves with 2 people's money.
The family holds the money; we pay the guests (manual payment, admin ticks Paid).

Stack: **Next.js (App Router, TypeScript)** on **Vercel**, **Supabase** Postgres +
Auth (Google sign-in) + Storage. Code on **GitHub**.

---

## Setup (one time, ~15 minutes)

### 1. Supabase — database, auth, storage
1. Go to https://supabase.com → **Sign in with Google** → **New project**.
   Name it `meher-invitations`, pick a strong database password, region close to you.
2. Open **SQL Editor** → paste all of [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
   This creates the tables, security (RLS), and the three photo buckets
   (`design-photos`, `couple-photos`, `guest-photos`).
3. **Authentication → Providers → Google**: enable it.
   - You need a Google OAuth client: https://console.cloud.google.com →
     APIs & Services → Credentials → Create OAuth client ID (Web application).
   - Authorized redirect URI: the callback URL Supabase shows on that page
     (`https://YOUR-PROJECT.supabase.co/auth/v1/callback`).
   - Paste the Client ID + Secret into Supabase and save.
4. **Authentication → URL Configuration**:
   - Site URL: your Vercel URL (add it after step 3 below, e.g. `https://meher.vercel.app`)
   - Redirect URLs: add `https://YOUR-SITE.vercel.app/admin`
     (and `http://localhost:3000/admin` for local testing).
5. **Project Settings → API**: copy these three values for Vercel:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (secret, server only)

### 2. GitHub — code
1. Go to https://github.com → **Sign in with Google** (or your GitHub account).
2. Create a new **private** repository, e.g. `meher-invitations`. Do not add a README.
3. Push this folder:
   ```bash
   cd meher-nextjs
   git init
   git add .
   git commit -m "Meher invitations platform"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/meher-invitations.git
   git push -u origin main
   ```

### 3. Vercel — deploy
1. Go to https://vercel.com → **Sign in with Google** (or Continue with GitHub).
2. **Add New → Project** → import `meher-invitations` from GitHub.
3. Framework preset: **Next.js** (auto-detected). Root directory: `./`.
4. **Environment Variables** — add all five from [`.env.example`](.env.example):
   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key |
   | `ADMIN_EMAILS` | your Google email, e.g. `you@gmail.com` (comma-separate for more admins) |
   | `NEXT_PUBLIC_SITE_URL` | your Vercel URL, e.g. `https://meher.vercel.app` |
5. **Deploy**. When it finishes, copy the live URL.
6. Go back to Supabase **Authentication → URL Configuration** and set the
   Site URL + redirect URL to that live URL (step 1.4). If `NEXT_PUBLIC_SITE_URL`
   changed, update it in Vercel and redeploy.

Every `git push` to `main` now auto-deploys.

### Local development
```bash
cp .env.example .env.local   # fill in your Supabase values
npm install
npm run dev                  # http://localhost:3000
```

---

## How it works

- **Home `/`** — weddings coming up, each separate, route explanation per wedding.
- **Order `/order`** — a couple orders their meher: design (or bring their own
  design photo), names, date, hotel, location by one-click GPS or typed text,
  amount per person × number of people with live 10% exact total.
- **Guest `/invite/[token]`** — personal link. Design photo + bottom strip with
  their name baked in, Door pass QR + Get paid QR, countdown, route explanation
  (written directions, separate Open in Google Maps button), downloadable
  invitation photo PNG. Name + phone entered once, then locked. Guest may add
  their own photo + phone — stored for Admin, **never** on the invitation photo.
- **Get paid** — hidden/secure until admin unlocks or the unlock time arrives.
  Guest submits phone (Somali format), holder name, EVC Plus / eDahab / Jeeb →
  "Request success — wait 5 minutes to get paid" → admin sends money manually
  and ticks **Paid** → guest sees Paid. One payout per invitation and per phone
  per wedding, enforced by database constraints.
- **Admin `/admin`** — Google sign-in, email must be in `ADMIN_EMAILS`.
  Manage each wedding separately: settings, design/couple photo upload,
  unlock/hide money, make named or blank token invitations, share links,
  guest list search/filter, door check-in, payment dashboard
  (expected / 10% / exact total / requested / paid / remaining), activity log,
  CSV exports, meher orders inbox (Apply creates a **new** wedding).
- **Cross-wedding isolation** — every token belongs to one wedding. Scanning
  wedding A's guest at wedding B's door, or trying to get paid from wedding B's
  money, is rejected server-side.

## Security notes
- All data access goes through Next.js route handlers with the service-role key.
  RLS is enabled with no public policies, so the anon key cannot read tables.
- `SUPABASE_SERVICE_ROLE_KEY` must only live in Vercel env vars / `.env.local`.
  Never commit it. `.env*` is gitignored.
- Admin access = Google sign-in **and** email in `ADMIN_EMAILS`.
