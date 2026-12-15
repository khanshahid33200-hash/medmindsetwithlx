-- ============================================================================
-- 008_mt_foundation.sql
-- Mock Test Platform PRD v1.0 — Phase 1 Foundation Schema
-- All tables prefixed with mt_, RLS enabled with NO public policies.
-- Run in Supabase SQL Editor with Role = postgres
-- ============================================================================

create table if not exists public.mt_student_profiles (
  student_id uuid primary key,
  email text,
  full_name text,
  avatar_url text,
  nickname text,
  phone text,
  consent_accepted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.mt_tests (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  category text,
  subject text,
  description text,
  instructions text,
  duration_min int not null check (duration_min between 1 and 300),
  marks_correct numeric(5,2) not null default 1 check (marks_correct > 0),
  marks_negative numeric(5,2) not null default 0.25 check (marks_negative >= 0),
  price_paise int not null default 1000 check (price_paise >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'closed')),
  starts_at timestamptz,
  ends_at timestamptz,
  answers_release text not null default 'after_window'
    check (answers_release in ('after_submit', 'after_window')),
  practice_after_close boolean not null default false,
  light_deterrents boolean not null default true,
  shuffle_questions boolean not null default false,
  shuffle_options boolean not null default false,
  key_version int not null default 1,
  created_by uuid,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.mt_questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.mt_tests(id) on delete cascade,
  position int not null,
  subject text,
  body text not null,
  image_url text,
  options jsonb not null,
  status text not null default 'active' check (status in ('active', 'bonus', 'dropped')),
  unique (test_id, position)
);

create table if not exists public.mt_question_keys (
  question_id uuid primary key references public.mt_questions(id) on delete cascade,
  correct_option char(1) not null check (correct_option in ('a', 'b', 'c', 'd')),
  explanation text
);

create table if not exists public.mt_orders (
  id text primary key,
  student_id uuid not null,
  test_id uuid not null references public.mt_tests(id),
  amount_paise int not null check (amount_paise > 0),
  status text not null default 'created'
    check (status in ('created', 'pending', 'paid', 'failed', 'expired', 'refunded')),
  cf_order_id text unique,
  payment_session_id text,
  cf_payment_id text unique,
  payment_method text,
  expires_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists mt_orders_student
  on public.mt_orders (student_id, test_id, status);

create table if not exists public.mt_access (
  student_id uuid not null,
  test_id uuid not null references public.mt_tests(id),
  order_id text references public.mt_orders(id),
  granted_at timestamptz not null default timezone('utc', now()),
  revoked_at timestamptz,
  primary key (student_id, test_id)
);

create table if not exists public.mt_webhook_events (
  event_key text primary key,
  type text,
  order_id text,
  received_at timestamptz not null default timezone('utc', now()),
  processed_at timestamptz,
  payload jsonb
);

create table if not exists public.mt_attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null,
  test_id uuid not null references public.mt_tests(id),
  attempt_no int not null,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'submitted', 'auto_submitted')),
  ranked boolean not null default false,
  started_at timestamptz not null default timezone('utc', now()),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  question_order uuid[] not null,
  option_order jsonb,
  responses jsonb not null default '{}'::jsonb,
  current_index int not null default 0,
  device_id text,
  sync_seq int not null default 0,
  last_sync_at timestamptz,
  tab_hidden_count int not null default 0,
  key_version int,
  score numeric(7,2),
  correct int,
  wrong int,
  unattempted int,
  accuracy numeric(5,2),
  unique (test_id, student_id, attempt_no)
);

create unique index if not exists mt_one_active
  on public.mt_attempts (student_id, test_id)
  where status = 'in_progress';

create index if not exists mt_attempts_test_status
  on public.mt_attempts (test_id, status, expires_at);

create index if not exists mt_attempts_student
  on public.mt_attempts (student_id, started_at desc);

create table if not exists public.mt_first_results (
  student_id uuid not null,
  test_id uuid not null references public.mt_tests(id),
  attempt_id uuid not null references public.mt_attempts(id),
  score numeric(7,2) not null,
  correct int,
  wrong int,
  unattempted int,
  submitted_at timestamptz not null,
  primary key (student_id, test_id)
);

create index if not exists mt_first_rank
  on public.mt_first_results (test_id, score desc);

create table if not exists public.mt_audit_logs (
  id bigserial primary key,
  admin_id uuid,
  action text not null,
  entity text,
  entity_id text,
  meta jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.mt_rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 1,
  primary key (key, window_start)
);

-- Updated_at triggers
drop trigger if exists trg_mt_student_profiles_updated_at on public.mt_student_profiles;
create trigger trg_mt_student_profiles_updated_at
  before update on public.mt_student_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_mt_tests_updated_at on public.mt_tests;
create trigger trg_mt_tests_updated_at
  before update on public.mt_tests
  for each row execute function public.set_updated_at();

-- Enable RLS on every mt_ table with NO public policies (server service_role only)
alter table public.mt_student_profiles enable row level security;
alter table public.mt_tests enable row level security;
alter table public.mt_questions enable row level security;
alter table public.mt_question_keys enable row level security;
alter table public.mt_orders enable row level security;
alter table public.mt_access enable row level security;
alter table public.mt_webhook_events enable row level security;
alter table public.mt_attempts enable row level security;
alter table public.mt_first_results enable row level security;
alter table public.mt_audit_logs enable row level security;
alter table public.mt_rate_limits enable row level security;

-- ============================================================================
-- Postgres Rate Limiter Function (Section 13)
-- ============================================================================
create or replace function public.mt_rate_limit_hit(
  p_key text,
  p_window_seconds int,
  p_max_hits int
)
returns table (
  allowed boolean,
  hits int,
  retry_after int
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := timezone('utc', now());
  v_epoch bigint := floor(extract(epoch from v_now));
  v_win_epoch bigint := (v_epoch / p_window_seconds) * p_window_seconds;
  v_window_start timestamptz := to_timestamp(v_win_epoch) at time zone 'utc';
  v_hits int;
  v_retry int;
begin
  -- Opportunistic cleanup of rows older than 1 day
  delete from public.mt_rate_limits
  where window_start < v_now - interval '1 day';

  insert into public.mt_rate_limits (key, window_start, hits)
  values (p_key, v_window_start, 1)
  on conflict (key, window_start)
  do update set hits = public.mt_rate_limits.hits + 1
  returning public.mt_rate_limits.hits into v_hits;

  v_retry := greatest(1, (v_win_epoch + p_window_seconds - v_epoch)::int);

  return query select (v_hits <= p_max_hits), v_hits, v_retry;
end;
$$;

-- ============================================================================
-- Atomic CSV Question Import Transaction (Section 11.2)
-- ============================================================================
create or replace function public.mt_import_questions_tx(
  p_test_id uuid,
  p_admin_id uuid,
  p_rows jsonb
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_test_status text;
  v_attempt_count int;
  v_max_pos int;
  v_item jsonb;
  v_qid uuid;
  v_inserted int := 0;
begin
  select status into v_test_status
  from public.mt_tests
  where id = p_test_id
  for update;

  if v_test_status is null then
    raise exception 'TEST_NOT_FOUND';
  end if;

  if v_test_status <> 'draft' then
    select count(*) into v_attempt_count
    from public.mt_attempts
    where test_id = p_test_id;

    if v_attempt_count > 0 then
      raise exception 'IMPORT_LOCKED_ATTEMPTS_EXIST';
    end if;
  end if;

  select coalesce(max(position), 0) into v_max_pos
  from public.mt_questions
  where test_id = p_test_id;

  for v_item in select * from jsonb_array_elements(p_rows)
  loop
    v_max_pos := v_max_pos + 1;

    insert into public.mt_questions (
      test_id, position, subject, body, image_url, options, status
    )
    values (
      p_test_id,
      v_max_pos,
      nullif(trim(coalesce(v_item->>'subject', '')), ''),
      v_item->>'body',
      nullif(trim(coalesce(v_item->>'image_url', '')), ''),
      v_item->'options',
      'active'
    )
    returning id into v_qid;

    insert into public.mt_question_keys (
      question_id, correct_option, explanation
    )
    values (
      v_qid,
      lower(v_item->>'correct_option'),
      nullif(trim(coalesce(v_item->>'explanation', '')), '')
    );

    v_inserted := v_inserted + 1;
  end loop;

  insert into public.mt_audit_logs (admin_id, action, entity, entity_id, meta)
  values (
    p_admin_id,
    'csv_import_questions',
    'mt_tests',
    p_test_id::text,
    jsonb_build_object('inserted', v_inserted)
  );

  return v_inserted;
end;
$$;
