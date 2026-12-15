# Mock Test Platform v1.0 — Architecture Decisions (`DECISIONS.md`)

Generated during **Phase 0 (Inspect)** per Mock Test Platform PRD v1.0.

## 1. Framework & Routing
- **Framework**: Next.js `16.5.1` (`next: ^16.1.0`) with **App Router**, React `19.2.0`, TypeScript `5.8.0`, Tailwind CSS v4, Zod `^4.3.0`.
- **Middleware**: Uses Next.js 16 `src/proxy.ts` (currently matching `/admin/:path*`). We will keep `src/proxy.ts` and extend cookie/session refresh cleanly for student routes if needed, or enforce `requireStudent()` / `requireAdmin()` in every server component & route handler.
- **UI**: Reuse existing site header/footer (`SiteHeader`, `SiteFooter`), frosted-glass theme, `PageHero`, and `AdminShell` sidebar (`src/components/admin/AdminShell.tsx`). No new UI framework.

## 2. Authentication & Identity (`requireStudent()` & `requireAdmin()`)
- **Existing Auth**: Supabase Auth (`@supabase/ssr` + `@supabase/supabase-js`) with `httpOnly` session cookies and `/auth/callback` (`src/app/auth/callback/route.ts`).
- **Admin Role Check**: `getVerifiedSuperAdmin()` / `requireSuperAdmin()` in `src/lib/auth.ts` verifies `supabase.auth.getUser()` AND `public.admin_profiles` (`role = 'super_admin'`, `is_active = true`).
- **Student Identity Gap (Important)**: `/login` (`src/app/(public)/login/page.tsx`) is currently a Phase 1 placeholder — **Google OAuth is not wired yet** and there is no `students` profile table yet.
  - **Decision**: Wire **Google OAuth** via Supabase Auth (`supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: '/auth/callback?next=/mock-tests' } })`) on `/login`, and create a lightweight `mt_student_profiles` table (`student_id uuid primary key references auth.users(id)`, `email`, `full_name`, `avatar_url`, `nickname`, `phone`, `consent_accepted_at`, `created_at`, `updated_at`) to store nickname, 10-digit Indian phone (for Cashfree), and Terms/Privacy consent without duplicating `auth.users`.
  - **Owner Action Required**: Enable Google OAuth Provider (Client ID + Client Secret) in Supabase Dashboard → Authentication → Providers → Google.

## 3. Database & Existing `mock_tests` Tables
- **Existing Tables**: `001`–`005` CMS tables (`admin_profiles`, `website_content`, `website_settings`, `pdf_resources`, `announcements`, `educational_categories`, `youtube_videos`, `contact_messages`) plus `006_mock_exam_system.sql` / `007_import_previous_ranks.sql` (`mock_tests`, `mock_test_attempts` containing `gims-mock-1` and `879` historical ranks).
- **Decision**: Per PRD Section 0, build the new paid platform as an isolated `mt_` module (`mt_student_profiles`, `mt_tests`, `mt_questions`, `mt_question_keys`, `mt_orders`, `mt_access`, `mt_webhook_events`, `mt_attempts`, `mt_first_results`, `mt_audit_logs`, `mt_rate_limits`) via versioned SQL migrations (`008_mt_platform.sql`, etc.), keeping all `mt_` tables RLS-enabled with **no public policies** (server-side access via `createServiceSupabaseClient()` or pooled `DATABASE_URL` only).
- **Legacy `gims-mock-1` Compatibility**: Keep existing `mock_tests` / `mock_test_attempts` untouched until Phase 2/7 migration or keep `/mock-tests/gims-mock-1` accessible as the free pilot/archive test while new `mt_*` tests live under `/mock-tests`.

## 4. Database Access & Transactions
- **Existing Env**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` are configured. `DATABASE_URL` (pooled transaction connection string) is **not** currently in `.env.local`.
- **Decision**: Use Supabase `SUPABASE_SERVICE_ROLE_KEY` + PostgreSQL **SQL RPC functions** (`security definer`) for atomic multi-step transactions (`SELECT ... FOR UPDATE` in `mt_finalize_attempt`, `mt_merge_responses`, `mt_apply_payment_result`, `mt_rescore_test`, `mt_rate_limit_hit`, `mt_csv_import`) so transactions are 100% atomic with minimal round trips even without `pg` direct `DATABASE_URL` (or optionally use `DATABASE_URL` if provided).

## 5. Payments & Legal Pages
- **Cashfree**: Install `cashfree-pg` (server) and `@cashfreepayments/cashfree-js` (client) in Phase 4. All Cashfree secrets (`CASHFREE_ENV`, `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`, `CASHFREE_API_VERSION=2026-01-01`) stay server-only; only `NEXT_PUBLIC_CASHFREE_MODE` is public.
- **Legal Pages**: `/privacy-policy` and `/contact` exist; `/terms-and-conditions` and `/refund-policy` do not exist yet and will be added in Phase 6 (or earlier before Cashfree KYC).

## 6. Hosting & Plan Check (Owner Action)
- **Hosting**: Vercel (`medmindsetwithlx`, Next.js 16.5.1) behind Cloudflare (`medmindsetwithlx.shahidkhan.site`), Supabase (`iwvyzjyebmlrqcfqlxpf`).
- **Owner Action**: Confirm Vercel & Supabase plans allow commercial paid usage and enable Supabase database backups before launching paid ₹10 tests.
