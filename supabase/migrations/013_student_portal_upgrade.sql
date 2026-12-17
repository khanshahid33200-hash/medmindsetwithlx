-- ============================================================================
-- 013_student_portal_upgrade.sql
-- Upgrades Student User System:
--   - Extended mt_student_profiles (unique student_code, dob, gender, state, city)
--   - Bundles (mt_bundles, mt_bundle_tests)
--   - Extended mt_access (access_source, bundle_id)
--   - Extended mt_orders (purchase_type, bundle_id, discount, gateway, refund fields)
-- Run in Supabase SQL Editor with Role = postgres AFTER 008-012
-- ============================================================================

alter table public.mt_student_profiles
  add column if not exists student_code text unique,
  add column if not exists dob date,
  add column if not exists gender text,
  add column if not exists state text,
  add column if not exists city text;

-- Backfill unique student_code for existing student rows
update public.mt_student_profiles
set student_code = 'LX-' || upper(substr(replace(student_id::text, '-', ''), 1, 8))
where student_code is null;

create table if not exists public.mt_bundles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  price_paise int not null default 0 check (price_paise >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.mt_bundle_tests (
  bundle_id uuid not null references public.mt_bundles(id) on delete cascade,
  test_id uuid not null references public.mt_tests(id) on delete cascade,
  primary key (bundle_id, test_id)
);

alter table public.mt_access
  add column if not exists access_source text not null default 'single'
    check (access_source in ('single', 'bundle', 'admin')),
  add column if not exists bundle_id uuid references public.mt_bundles(id) on delete set null;

alter table public.mt_orders
  add column if not exists purchase_type text not null default 'single'
    check (purchase_type in ('single', 'bundle')),
  add column if not exists bundle_id uuid references public.mt_bundles(id) on delete set null,
  add column if not exists original_amount_paise int,
  add column if not exists discount_paise int not null default 0,
  add column if not exists payment_gateway text not null default 'cashfree',
  add column if not exists refund_amount_paise int not null default 0,
  add column if not exists refunded_at timestamptz;

-- Allow partially_refunded status in mt_orders
alter table public.mt_orders drop constraint if exists mt_orders_status_check;
alter table public.mt_orders
  add constraint mt_orders_status_check
  check (status in ('created', 'pending', 'paid', 'failed', 'expired', 'refunded', 'partially_refunded'));

alter table public.mt_bundles enable row level security;
alter table public.mt_bundle_tests enable row level security;
