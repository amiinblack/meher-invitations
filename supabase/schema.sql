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
-- Public-read buckets for photos. Uploads happen server-side (service role).

insert into storage.buckets (id, name, public)
values
  ('design-photos', 'design-photos', true),
  ('couple-photos', 'couple-photos', true),
  ('guest-photos', 'guest-photos', true)
on conflict (id) do nothing;

-- Public read for the three photo buckets.
drop policy if exists "public read photos" on storage.objects;
create policy "public read photos" on storage.objects
  for select using (bucket_id in ('design-photos','couple-photos','guest-photos'));

-- ============ OPTIONAL: prevent duplicate house weddings ============
-- The app already de-duplicates by couple names and seeds idempotently, so
-- this is belt-and-braces only. Run ONLY after deleting any existing
-- duplicate rows for these four couples (keep the earliest created_at per
-- couple, and move any guests first — deleting a wedding deletes its
-- guests), otherwise index creation fails.
-- create unique index if not exists weddings_house_couple_unique
--   on public.weddings (lower(trim(groom_name)), lower(trim(bride_name)))
--   where (lower(trim(groom_name)), lower(trim(bride_name))) in (
--     ('sultan','nafisa'), ('ahmed','hodan'),
--     ('yusuf','fadumo'), ('khalid','amina')
--   );
