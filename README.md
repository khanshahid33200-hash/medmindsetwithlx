# MED MINDSET WITH LX — Phase 1 Website & No-Code Admin Panel

Phase 1 delivers the complete public-facing educational website and single Super Admin CMS for **MED MINDSET WITH LX** (led by **Laxman Sir**) using Next.js App Router, TypeScript, Tailwind CSS, Supabase (PostgreSQL + Auth + Storage), and Vercel.

> **Scope Notice:** Phase 1 strictly covers the public website, Google Drive PDF library, YouTube synchronization, informational Test Series cards, Updates, Contact/Doubts form, Student Login preview, and Super Admin CMS. Interactive mock examination engines and student dashboards are reserved for Phase 2 (`/student/dashboard`, `/student/results`, `/student/history`).

---

## 1. Routes Overview

### Public Pages
| Page | Route | Description |
| --- | --- | --- |
| Home | `/` | Hero with teacher portrait slot, Latest 6 YouTube Classes, Test Series cards, Why Learn With Us, Join Community, Latest 3 Updates |
| About Us | `/about` | Platform intro (`@Med_mindsetwithLx`), Meet Laxman Sir, What We Teach (4 groups), Mission, Vision, Follow Our Journey |
| PDFs | `/pdfs` | Searchable, category-filtered study material library using validated Google Drive links (no PDFs stored on server) |
| Latest Videos | `/videos` | Full YouTube video library synced automatically from `@med_mindsetwithlx` |
| Updates | `/updates` | Searchable, category-filtered, paginated nursing & exam notifications |
| Mock Tests | `/mock-tests` | Frontend-only informational test series showcase + Phase 2 Coming Soon overview |
| Student Login | `/login` | Frontend-only login design clearly marked Coming Soon for Phase 2 |
| Contact Us | `/contact` | Doubt & inquiry form with category selector, honeypot, timing check, and IP-hash rate limiting |
| Privacy Policy | `/privacy-policy` | Editable privacy policy |
| Disclaimer | `/disclaimer` | Editable educational & official exam verification disclaimer |

### Super Admin Panel (`/admin`)
- `/admin/login` — Single Super Admin login + email password reset (public registration disabled)
- `/admin` — Dashboard overview (videos, PDFs, updates, test series, unread messages, last YouTube sync)
- `/admin/homepage` — Hero heading, description, Laxman Sir photo upload, CTA, social toggles, Why Learn points, Community copy
- `/admin/about` — About Us, Founder bio & photo upload, What We Teach groups, Mission, Vision, Privacy Policy, Disclaimer
- `/admin/videos` — Auto/manual YouTube sync, feature/hide, category assignment, homepage visibility toggle
- `/admin/pdfs` — Google Drive PDF resource CRUD, Drive URL validation, cover image upload, publish toggle
- `/admin/test-series` — Test series card CRUD, category, external URL, status (`coming_soon`, `active`, `hidden`), display order
- `/admin/announcements` — Updates CRUD, publish, schedule, expiry, feature/pin, optional image upload
- `/admin/categories` — Educational category management
- `/admin/contact` — Contact message search, category & status filtering, read/archive/delete
- `/admin/settings` — Logo/favicon upload, contact details, social URLs, SEO metadata, footer text

---

## 2. Environment Variables

Copy `.env.example` to `.env.local` in `web/`:

| Variable | Required | Exposure | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public | Canonical URLs, `sitemap.xml`, `robots.txt`, password reset redirects |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public | Supabase anon/publishable key (RLS-protected) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only | Used strictly on the server for YouTube sync and contact rate limiting |
| `YOUTUBE_CHANNEL_HANDLE` | Yes | Server/Public | `@med_mindsetwithlx` |
| `YOUTUBE_CHANNEL_ID` | Optional | Server | Explicit `UC...` channel ID (auto-resolved if omitted) |
| `YOUTUBE_API_KEY` | Optional | Server-only | Optional YouTube Data API v3 fallback (10,000 quota units/day free limit) |
| `CRON_SECRET` | Yes (Prod) | Server-only | Protects `/api/cron/youtube-sync` |

---

## 3. Supabase Setup & SQL Migrations

1. Create a free Supabase project and open **SQL Editor**.
2. Execute:
   1. `supabase/migrations/001_initial_schema.sql` — Creates all 9 tables (`admin_profiles`, `website_content`, `website_settings`, `pdf_resources`, `announcements`, `educational_categories`, `test_series`, `youtube_videos`, `contact_messages`), triggers, indexes, RLS policies, and the `site-assets` image storage bucket.
   2. `supabase/migrations/002_seed_content.sql` — Seeds settings, categories, test series cards, editable page sections, and starter announcements.
   *(If upgrading an earlier 7-table install, run `supabase/migrations/003_upgrade_to_9_tables.sql` first, then `002_seed_content.sql`.)*
3. Disable public email signups in **Supabase Auth -> Providers -> Email**.
4. Create the single Super Admin user in **Authentication -> Users -> Add user**, then insert their UUID into `public.admin_profiles`:
   ```sql
   insert into public.admin_profiles (user_id, email, full_name, role, is_active)
   values ('PASTE-AUTH-USER-UUID-HERE', 'admin@yourdomain.com', 'Super Admin', 'super_admin', true);
   ```
5. Add `https://your-domain.com/auth/callback` and `http://localhost:3000/auth/callback` to **Authentication -> URL Configuration -> Redirect URLs**.

---

## 4. Free-Tier Service Limits & Constraints

| Service | Free-Tier Limits | Safeguards Implemented |
| --- | --- | --- |
| **Supabase Free** | 500 MB DB, 1 GB Storage, 50,000 MAUs; pauses after 7 days of zero activity | No PDF binaries stored (Google Drive links only); 3 MB image upload limit; cached reads |
| **Vercel Hobby** | 100 GB bandwidth/month; Cron jobs capped at **1 run/day** per job | Daily cron (`0 6 * * *`), ISR (`revalidate = 180-300s`), `revalidateTag` on admin edits |
| **YouTube RSS / API** | RSS returns latest 15 videos (no quota); Data API v3 has 10,000 units/day | RSS primary; `playlistItems` fallback uses 2 units/sync |
| **Upstash / Redis** | Excluded in Phase 1 | Contact rate limiting uses privacy-preserving `ip_hash` in PostgreSQL |

---

## 5. Local Development & Deployment

```bash
cd web
npm install
npm run typecheck
npm run lint
npm run build
npm run dev
```

Deploy to Vercel with **Root Directory** set to `web` and all environment variables from `.env.example` configured.
