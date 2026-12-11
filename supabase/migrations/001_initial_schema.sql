-- ============================================================================
-- MED MINDSET WITH LX — Phase 1 Initial Schema & RLS Policies (9 Tables)
-- Strictly Phase 1: Public Website + No-Code Super Admin CMS
-- Mock Test Engine & Student Dashboard are intentionally reserved for Phase 2.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper function: automatically update updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================================
-- 1. admin_profiles (Single Super Admin)
-- ============================================================================
create table if not exists public.admin_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default 'Super Admin',
  role text not null default 'super_admin' check (role in ('super_admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Enforce single Super Admin invariant at database level
create unique index if not exists idx_single_super_admin
  on public.admin_profiles (role)
  where role = 'super_admin';

create trigger trg_admin_profiles_updated_at
  before update on public.admin_profiles
  for each row execute function public.set_updated_at();

-- Helper function: checks whether current JWT user is the active Super Admin
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_profiles
    where user_id = auth.uid()
      and role = 'super_admin'
      and is_active = true
  );
$$;

-- ============================================================================
-- 2. website_content (Editable CMS sections for Home, About, Legal pages)
-- ============================================================================
create table if not exists public.website_content (
  id uuid primary key default gen_random_uuid(),
  page_key text not null check (page_key in ('home', 'about', 'privacy_policy', 'disclaimer')),
  section_key text not null,
  content jsonb not null default '{}'::jsonb,
  is_published boolean not null default true,
  updated_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (page_key, section_key)
);

create index if not exists idx_website_content_page
  on public.website_content (page_key, is_published);

create trigger trg_website_content_updated_at
  before update on public.website_content
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 3. website_settings (Global site configuration, branding, SEO, social URLs)
-- ============================================================================
create table if not exists public.website_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null unique default 'default' check (singleton_key = 'default'),
  site_name text not null default 'MED MINDSET WITH LX',
  tagline text not null default 'Nursing Education & Government Exam Preparation',
  logo_url text default '/logo.png',
  favicon_url text,
  seo_title text not null default 'MED MINDSET WITH LX | Nursing Education & Government Exam Preparation',
  seo_description text not null default 'Online nursing education and government nursing examination preparation platform led by Laxman Sir.',
  contact_email text not null default 'contact@medmindsetwithlx.com',
  contact_phone text,
  contact_location text default 'India',
  whatsapp_url text not null default 'https://chat.whatsapp.com/JU6suQs4UkbFhnam8MA03X?s=cl&p=a&iam=2',
  instagram_url text not null default 'https://www.instagram.com/med_mindset_with_lx?jplx=MTEyeXZxbmoxazJqdA==',
  youtube_url text not null default 'https://youtube.com/@med_mindsetwithlx?si=i5LrD4IzmVFFN2NW',
  youtube_channel_handle text not null default '@med_mindsetwithlx',
  youtube_channel_id text,
  footer_about text not null default 'Online nursing education and government nursing examination preparation platform led by Laxman Sir.',
  footer_copyright text not null default 'MED MINDSET WITH LX. All rights reserved.',
  last_youtube_sync_at timestamptz,
  youtube_sync_status text default 'never',
  youtube_sync_error text,
  updated_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_website_settings_updated_at
  before update on public.website_settings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 4. pdf_resources (Google Drive PDF Study Material Library — No PDF uploads)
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

create trigger trg_pdf_resources_updated_at
  before update on public.pdf_resources
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 5. announcements (Nursing updates, notifications, exam alerts)
-- ============================================================================
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  summary text not null default '',
  body text not null default '',
  category_tag text not null default 'Recruitment Notification',
  external_url text,
  image_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'scheduled', 'archived')),
  is_pinned boolean not null default false,
  published_at timestamptz,
  scheduled_for timestamptz,
  expires_at timestamptz,
  created_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_announcements_public_feed
  on public.announcements (status, is_pinned desc, published_at desc);

create index if not exists idx_announcements_expiry
  on public.announcements (expires_at);

create trigger trg_announcements_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 6. educational_categories (NORCET, AIIMS, GNM, Nursing Officer, Community Health)
-- ============================================================================
create table if not exists public.educational_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  short_label text,
  description text not null default '',
  target_audience text,
  display_order integer not null default 0,
  is_enabled boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_educational_categories_order
  on public.educational_categories (is_enabled, display_order);

create trigger trg_educational_categories_updated_at
  before update on public.educational_categories
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 7. test_series (Informational Test Series Cards — Phase 1 frontend only)
-- ============================================================================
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

create trigger trg_test_series_updated_at
  before update on public.test_series
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 8. youtube_videos (Synced from @med_mindsetwithlx RSS / YouTube Data API)
-- ============================================================================
create table if not exists public.youtube_videos (
  id uuid primary key default gen_random_uuid(),
  youtube_video_id text not null unique,
  title text not null,
  description text not null default '',
  thumbnail_url text not null,
  watch_url text not null,
  channel_id text,
  category_id uuid references public.educational_categories(id) on delete set null,
  published_at timestamptz not null,
  is_featured boolean not null default false,
  is_visible boolean not null default true,
  show_on_homepage boolean not null default true,
  is_community_awareness boolean not null default false,
  sync_source text not null default 'rss' check (sync_source in ('rss', 'api', 'manual')),
  raw_metadata jsonb not null default '{}'::jsonb,
  last_synced_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_youtube_videos_public
  on public.youtube_videos (is_visible, show_on_homepage, is_featured desc, published_at desc);

create index if not exists idx_youtube_videos_category
  on public.youtube_videos (category_id, published_at desc);

create trigger trg_youtube_videos_updated_at
  before update on public.youtube_videos
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 9. contact_messages (Secure Contact Us / Have a Doubt submissions)
-- ============================================================================
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text not null,
  category text not null default 'General Enquiry',
  message text not null,
  status text not null default 'unread' check (status in ('unread', 'read', 'archived')),
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_contact_messages_status_created
  on public.contact_messages (status, category, created_at desc);

create index if not exists idx_contact_messages_ip_hash_created
  on public.contact_messages (ip_hash, created_at desc);

create trigger trg_contact_messages_updated_at
  before update on public.contact_messages
  for each row execute function public.set_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.admin_profiles enable row level security;
alter table public.website_content enable row level security;
alter table public.website_settings enable row level security;
alter table public.pdf_resources enable row level security;
alter table public.announcements enable row level security;
alter table public.educational_categories enable row level security;
alter table public.test_series enable row level security;
alter table public.youtube_videos enable row level security;
alter table public.contact_messages enable row level security;

-- admin_profiles
create policy "Super admin can read own profile"
  on public.admin_profiles for select
  using (auth.uid() = user_id and public.is_super_admin());

create policy "Super admin can update own profile"
  on public.admin_profiles for update
  using (auth.uid() = user_id and public.is_super_admin())
  with check (auth.uid() = user_id and public.is_super_admin());

-- website_content
create policy "Public can read published website content"
  on public.website_content for select
  using (is_published = true);

create policy "Super admin has full access to website content"
  on public.website_content for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- website_settings
create policy "Public can read website settings"
  on public.website_settings for select
  using (true);

create policy "Super admin has full access to website settings"
  on public.website_settings for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- pdf_resources
create policy "Public can read published pdf resources"
  on public.pdf_resources for select
  using (is_published = true);

create policy "Super admin has full access to pdf resources"
  on public.pdf_resources for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- announcements
create policy "Public can read active announcements"
  on public.announcements for select
  using (
    (
      status = 'published'
      or (status = 'scheduled' and scheduled_for is not null and scheduled_for <= timezone('utc', now()))
    )
    and (expires_at is null or expires_at > timezone('utc', now()))
  );

create policy "Super admin has full access to announcements"
  on public.announcements for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- educational_categories
create policy "Public can read enabled categories"
  on public.educational_categories for select
  using (is_enabled = true);

create policy "Super admin has full access to categories"
  on public.educational_categories for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- test_series
create policy "Public can read visible test series"
  on public.test_series for select
  using (is_visible = true and status <> 'hidden');

create policy "Super admin has full access to test series"
  on public.test_series for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- youtube_videos
create policy "Public can read visible youtube videos"
  on public.youtube_videos for select
  using (is_visible = true);

create policy "Super admin has full access to youtube videos"
  on public.youtube_videos for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- contact_messages (NEVER publicly readable)
create policy "Super admin can read contact messages"
  on public.contact_messages for select
  using (public.is_super_admin());

create policy "Super admin can update contact messages"
  on public.contact_messages for update
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "Super admin can delete contact messages"
  on public.contact_messages for delete
  using (public.is_super_admin());

create policy "Public can submit contact messages"
  on public.contact_messages for insert
  with check (
    char_length(trim(name)) between 2 and 120
    and char_length(trim(email)) between 5 and 180
    and char_length(trim(subject)) between 2 and 200
    and char_length(trim(message)) between 10 and 4000
    and status = 'unread'
  );

-- ============================================================================
-- STORAGE BUCKET FOR BRAND ASSETS, TEACHER PHOTO & COVER IMAGES (No PDFs!)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-assets',
  'site-assets',
  true,
  3145728, -- 3 MB max for photos/logos/covers
  array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon']
)
on conflict (id) do nothing;

create policy "Public can view site assets"
  on storage.objects for select
  using (bucket_id = 'site-assets');

create policy "Super admin can upload site assets"
  on storage.objects for insert
  with check (bucket_id = 'site-assets' and public.is_super_admin());

create policy "Super admin can update site assets"
  on storage.objects for update
  using (bucket_id = 'site-assets' and public.is_super_admin());

create policy "Super admin can delete site assets"
  on storage.objects for delete
  using (bucket_id = 'site-assets' and public.is_super_admin());
