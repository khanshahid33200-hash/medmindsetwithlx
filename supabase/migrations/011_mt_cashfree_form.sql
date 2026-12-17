-- ============================================================================
-- 011_mt_cashfree_form.sql
-- Integrates Cashfree Payment Form (https://payments.cashfree.com/forms?code=MEDMINDSETWITHLX)
-- with signed webhook verification, email/phone matching, and admin access control.
-- Run in Supabase SQL Editor with Role = postgres AFTER 008, 009, 010
-- ============================================================================

alter table public.mt_tests
  add column if not exists payment_url text
  default 'https://payments.cashfree.com/forms?code=MEDMINDSETWITHLX';

create table if not exists public.mt_verified_payments (
  id uuid primary key default gen_random_uuid(),
  cf_payment_id text unique not null,
  cf_order_id text,
  customer_email text,
  customer_phone text,
  amount_paise int not null check (amount_paise >= 0),
  currency text not null default 'INR',
  form_code text,
  test_id uuid references public.mt_tests(id) on delete set null,
  student_id uuid,
  status text not null default 'paid' check (status in ('paid', 'refunded')),
  paid_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_mt_verified_payments_email
  on public.mt_verified_payments (lower(customer_email));

create index if not exists idx_mt_verified_payments_phone
  on public.mt_verified_payments (customer_phone);

alter table public.mt_verified_payments enable row level security;
