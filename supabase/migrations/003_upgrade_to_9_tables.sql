-- ============================================================================
-- MED MINDSET WITH LX — Incremental Upgrade Migration (7 -> 9 Tables)
-- Run this ONLY if you previously executed the earlier 7-table 001_initial_schema.sql.
-- ============================================================================

create table if not exists public.pdf_resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null default 'Nursing Notes',
  drive_url text not null,
  cover_image_url text,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_pdf_resources_published
  on public.pdf_resources (is_published, display_order, created_at desc);

create table if not exists public.test_series (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  category text not null default 'AIIMS NORCET',
  tests_count_label text,
  access_info text not null default 'Coming Soon in Phase 2',
  external_url text,
  status text not null default 'coming_soon' check (status in ('coming_soon', 'active', 'hidden')),
  is_visible boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_test_series_visible
  on public.test_series (is_visible, display_order);

alter table public.announcements add column if not exists image_url text;
alter table public.youtube_videos add column if not exists show_on_homepage boolean not null default true;
alter table public.contact_messages add column if not exists category text not null default 'General Enquiry';

alter table public.pdf_resources enable row level security;
alter table public.test_series enable row level security;

drop policy if exists "Public can read published pdf resources" on public.pdf_resources;
create policy "Public can read published pdf resources"
  on public.pdf_resources for select
  using (is_published = true);

drop policy if exists "Super admin has full access to pdf resources" on public.pdf_resources;
create policy "Super admin has full access to pdf resources"
  on public.pdf_resources for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "Public can read visible test series" on public.test_series;
create policy "Public can read visible test series"
  on public.test_series for select
  using (is_visible = true and status <> 'hidden');

drop policy if exists "Super admin has full access to test series" on public.test_series;
create policy "Super admin has full access to test series"
  on public.test_series for all
  using (public.is_super_admin())
  with check (public.is_super_admin());
