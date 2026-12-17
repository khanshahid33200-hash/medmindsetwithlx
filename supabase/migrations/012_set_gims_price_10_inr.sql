-- ============================================================================
-- 012_set_gims_price_10_inr.sql
-- Sets GIMS Mock Test - 1 price to ₹10 INR (1000 paise) for all users
-- and attaches the Cashfree Payment Form URL.
-- Run in Supabase SQL Editor with Role = postgres
-- ============================================================================

update public.mt_tests
set
  price_paise = 1000,
  payment_url = 'https://payments.cashfree.com/forms?code=MEDMINDSETWITHLX',
  status = 'published'
where slug = 'gims-mock-1';
