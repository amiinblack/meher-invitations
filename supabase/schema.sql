-- Meher Invitations — Supabase schema
-- Run this once in Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- ============ TABLES ============

create table if not exists public.weddings (
  id uuid primary key default gen_random_uuid(),
  groom_name text not null,
  bride_name text not null,
  starts_at timestamptz not null,
  venue text not null default '',
  location_text text not null default '',
  venue_lat double precision,
  venue_lng double precision,
  route_explanation text not null default '',
  message text not null default 'We invite you to our meher and wedding — welcome!',
  design_style text not null default 'emerald-arch',
  design_photo_url text,
  couple_photo_url text,
  amount_per_person_cents integer not null default 2000 check (amount_per_person_cents >= 0),
  number_of_people integer not null default 100 check (number_of_people >= 0),
  guest_limit integer not null default 0 check (guest_limit >= 0), -- 0 = no limit
  edit_lock_at timestamptz,
  money_hidden boolean not null default true,
  payment_open_manual boolean not null default false,
  payment_unlock_at timestamptz,
  organizer_name text not null default '',
  organizer_contact text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  token text not null unique,
  code text not null unique,
  name text not null default '',
  phone text not null default '',
  photo_url text,               -- guest's own photo: Admin only, never on invitation photo
  side text not null default '',
  party_size integer not null default 1 check (party_size between 1 and 20),
  claimed boolean not null default false,
  details_locked boolean not null default false,
  checked_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists guests_wedding_idx on public.guests(wedding_id);
create index if not exists guests_token_idx on public.guests(token);

create table if not exists public.payout_requests (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  phone text not null,
  holder_name text not null,
  payment_type text not null check (payment_type in ('EVC Plus','eDahab','Jeeb')),
  amount_cents integer not null check (amount_cents >= 0),
  status text not null default 'requested' check (status in ('requested','paid')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One payout per guest invitation, and one payout per phone, per wedding.
  unique (guest_id),
  unique (wedding_id, phone)
);
create index if not exists payouts_wedding_idx on public.payout_requests(wedding_id);

create table if not exists public.meher_orders (
  id uuid primary key default gen_random_uuid(),
  groom_name text not null,
  bride_name text not null,
  starts_at timestamptz,
  hotel text not null default '',
  location_text text not null default '',
  venue_lat double precision,
  venue_lng double precision,
  design_style text not null default 'emerald-arch',
  design_photo_url text,
  message text not null default '',
  amount_per_person_cents integer not null default 2000 check (amount_per_person_cents >= 0),
  number_of_people integer not null default 100 check (number_of_people >= 0),
  contact_name text not null default '',
  contact_phone text not null default '',
  status text not null default 'new' check (status in ('new','contacted','applied','done')),
  applied_wedding_id uuid references public.weddings(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid references public.weddings(id) on delete cascade,
  actor text not null default 'system',
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists audit_wedding_idx on public.audit_log(wedding_id, created_at desc);

-- ============ ROW LEVEL SECURITY ============
-- All app data access goes through Next.js route handlers using the
-- service-role key (server only). RLS is enabled with no public policies,
-- so the anon key cannot read or write these tables directly.

alter table public.weddings enable row level security;
alter table public.guests enable row level security;
alter table public.payout_requests enable row level security;
alter table public.meher_orders enable row level security;
alter table public.audit_log enable row level security;

-- ============ STORAGE BUCKETS ============
-- design-photos / couple-photos: public-read (they appear on invitations).
-- guest-photos: PRIVATE. A guest's own photo is Admin-only and must
-- never be readable by anyone holding/guessing a public URL. The app
-- already stores guest photos under 256-bit random paths and shows
-- them in Admin through short-lived signed URLs, so making the bucket
-- private does not break Admin.
--
-- OWNER ACTION (one time, in Supabase Dashboard — code cannot do this):
--   Storage -> guest-photos -> bucket settings -> turn OFF "Public bucket"
-- or run exactly these two statements in the SQL Editor:
--   update storage.buckets set public = false where id = 'guest-photos';
--   -- and re-create the public-read policy below without guest-photos
-- Until that is done, anyone with a guest photo's exact URL can open it
-- (paths are unguessable, but the bucket is still public).

insert into storage.buckets (id, name, public)
values
  ('design-photos', 'design-photos', true),
  ('couple-photos', 'couple-photos', true),
  ('guest-photos', 'guest-photos', false)
on conflict (id) do update set public = excluded.public;

-- Public read for design/couple photos only — never guest photos.
drop policy if exists "public read photos" on storage.objects;
create policy "public read photos" on storage.objects
  for select using (bucket_id in ('design-photos','couple-photos'));

-- ============ FUTURE (not required to deploy current code) ============
-- House weddings are currently identified in code by exact seed match
-- (names + venue + date + design-photo path), never by names alone.
-- The durable fix is an explicit marker column, e.g.:
--   alter table public.weddings add column if not exists house_key text;
--   create unique index if not exists weddings_house_key_unique
--     on public.weddings (house_key) where house_key is not null;
-- then backfill house_key for the four seeded rows and switch the app
-- to match on it. Do NOT add a unique index on couple names: a real
-- customer couple can share names with a house couple.
--
-- Payment history protection is enforced in app code (delete guards).
-- A future migration can harden it in the schema: change
-- payout_requests / audit_log foreign keys from ON DELETE CASCADE to
-- ON DELETE RESTRICT (audit_log.wedding_id to ON DELETE SET NULL).
