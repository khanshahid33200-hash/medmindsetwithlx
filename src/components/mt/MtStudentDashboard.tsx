'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createBrowserSupabaseClient } from '@/lib/supabase/browser';
import type { Announcement, PdfResource } from '@/types/database';

interface StudentProfile {
  student_id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  nickname: string | null;
  phone: string | null;
}

interface DashboardTest {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  subject: string | null;
  description: string | null;
  duration_min: number;
  marks_correct: number;
  marks_negative: number;
  price_paise: number;
  question_count: number;
  owned: boolean;
}

interface MyTestRow {
  id: string;
  slug: string;
  title: string;
  question_count: number;
  duration_min: number;
  attempts_count: number;
  best_score: number | null;
  official_score: number | null;
}

interface AttemptHistoryRow {
  id: string;
  test_id: string;
  test_title: string;
  test_slug: string;
  attempt_no: number;
  status: string;
  ranked: boolean;
  score: number | null;
  accuracy: number | null;
  started_at: string;
}

interface OrderRow {
  id: string;
  test_title: string;
  amount_paise: number;
  status: string;
  payment_method: string | null;
  created_at: string;
}

interface DashboardPayload {
  profile: StudentProfile;
  activeAttempt: {
    attempt_id: string;
    test_slug: string;
    test_title: string;
    expires_at: string;
  } | null;
  latestResult: {
    attempt_id: string;
    test_slug: string;
    test_title: string;
    score: number;
    accuracy: number;
    ranked: boolean;
  } | null;
  availableTests: DashboardTest[];
  myTests: MyTestRow[];
  orders: OrderRow[];
}

type DashTab =
  | 'home'
  | 'available'
  | 'my_tests'
  | 'attempts'
  | 'materials'
  | 'rankings'
  | 'payments'
  | 'profile';

const TABS: Array<{ id: DashTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'available', label: 'Available Tests' },
  { id: 'my_tests', label: 'My Tests' },
  { id: 'attempts', label: 'My Attempts' },
  { id: 'materials', label: 'Study Materials' },
  { id: 'rankings', label: 'Rankings' },
  { id: 'payments', label: 'Payments' },
  { id: 'profile', label: 'Profile' },
];

export function MtStudentDashboard({
  announcements,
  pdfResources,
}: {
  announcements: Announcement[];
  pdfResources: PdfResource[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<DashTab>('home');
  const [loading, setLoading] = useState(true);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [data, setData] = useState<DashboardPayload | null>(null);

  // Attempts pagination
  const [attempts, setAttempts] = useState<AttemptHistoryRow[]>([]);
  const [attemptsPage, setAttemptsPage] = useState(1);
  const [attemptsTotal, setAttemptsTotal] = useState(0);

  // Profile editor
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch('/api/mt/student/dashboard');
        if (!active) return;
        if (res.status === 401) {
          setNeedsLogin(true);
          return;
        }
        if (res.ok) {
          const json = (await res.json()) as DashboardPayload;
          setData(json);
          setNickname(json.profile.nickname || '');
          setPhone(json.profile.phone || '');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (tab !== 'attempts' || needsLogin || !data) return;
    let active = true;
    async function fetchAttempts() {
      const res = await fetch(`/api/mt/student/attempts?page=${attemptsPage}`);
      if (active && res.ok) {
        const json = (await res.json()) as {
          attempts: AttemptHistoryRow[];
          total: number;
        };
        setAttempts(json.attempts ?? []);
        setAttemptsTotal(json.total ?? 0);
      }
    }
    void fetchAttempts();
    return () => {
      active = false;
    };
  }, [attemptsPage, data, needsLogin, tab]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch('/api/mt/student/profile', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nickname, phone }),
      });
      const json = (await res.json()) as {
        profile?: StudentProfile;
        error?: { message: string };
      };
      if (!res.ok || !json.profile) {
        setProfileMsg({ ok: false, text: json.error?.message || 'Could not save profile.' });
        return;
      }
      setData((prev) => (prev ? { ...prev, profile: json.profile! } : prev));
      setProfileMsg({ ok: true, text: 'Profile updated.' });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSignOut() {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push('/login');
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-[#486581]">
        Loading student dashboard...
      </div>
    );
  }

  if (needsLogin || !data) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h2 className="text-xl font-bold text-[#0B1F3A]">Sign in to Open Your Dashboard</h2>
        <p className="mt-2 text-sm text-[#486581]">
          Sign in with Google to view your mock tests, resume active exams, check rankings, and
          manage your profile.
        </p>
        <Link
          href="/login?next=/dashboard"
          className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-[#0D7A5F] px-6 text-sm font-semibold text-white hover:bg-[#095C47]"
        >
          Continue with Google →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Navigation Pills (360px friendly horizontal scroll) */}
      <div className="-mx-2 flex gap-2 overflow-x-auto px-2 pb-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-[40px] shrink-0 rounded-full px-4 text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-[#0B1F3A] text-white'
                : 'border border-slate-200 bg-white text-[#243B53] hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. HOME */}
      {tab === 'home' ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#0D7A5F] uppercase">Welcome back</p>
                <h2 className="mt-1 text-xl font-bold text-[#0B1F3A] sm:text-2xl">
                  {data.profile.nickname || data.profile.full_name}
                </h2>
                <p className="text-xs text-[#627D98]">{data.profile.email}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTab('available')}
                  className="min-h-[44px] rounded-full bg-[#0D7A5F] px-5 text-xs font-semibold text-white hover:bg-[#095C47]"
                >
                  Browse Mock Tests →
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="min-h-[44px] rounded-full border border-slate-300 bg-white px-4 text-xs font-semibold text-[#486581] hover:bg-slate-50"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>

          {data.activeAttempt ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-amber-900 uppercase">Exam in Progress</p>
                  <p className="mt-1 text-base font-bold text-[#0B1F3A]">
                    {data.activeAttempt.test_title}
                  </p>
                </div>
                <Link
                  href={`/mock-tests/exam/${data.activeAttempt.test_slug}`}
                  className="min-h-[44px] inline-flex items-center rounded-full bg-[#0B1F3A] px-5 text-xs font-semibold text-white"
                >
                  Resume Attempt →
                </Link>
              </div>
            </div>
          ) : null}

          {data.latestResult ? (
            <div className="rounded-2xl border border-[#BFE3D8] bg-[#EDF7F4] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#095C47] uppercase">Latest Result</p>
                  <p className="mt-1 text-base font-bold text-[#0B1F3A]">
                    {data.latestResult.test_title} — Score: {data.latestResult.score} (
                    {data.latestResult.accuracy}% accuracy)
                  </p>
                </div>
                <Link
                  href={`/mock-tests/exam/${data.latestResult.test_slug}/result/${data.latestResult.attempt_id}`}
                  className="min-h-[40px] inline-flex items-center rounded-full bg-white px-4 text-xs font-semibold text-[#095C47] ring-1 ring-[#BFE3D8]"
                >
                  View Scorecard →
                </Link>
              </div>
            </div>
          ) : null}

          {announcements.length > 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#0B1F3A]">Latest Announcements</h3>
                <Link href="/updates" className="text-xs font-semibold text-[#0D7A5F]">
                  View all →
                </Link>
              </div>
              <div className="mt-3 space-y-2.5">
                {announcements.slice(0, 3).map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-sm font-semibold text-[#0B1F3A]">{a.title}</p>
                    <p className="mt-0.5 text-xs text-[#486581]">{a.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 2. AVAILABLE TESTS */}
      {tab === 'available' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.availableTests.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-[#627D98]">
              No published mock tests available right now.
            </div>
          ) : (
            data.availableTests.map((t) => (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-[#EDF7F4] px-2.5 py-1 font-bold text-[#095C47]">
                      {t.price_paise === 0
                        ? 'Free'
                        : t.owned
                          ? 'Owned'
                          : `₹${(t.price_paise / 100).toFixed(0)}`}
                    </span>
                    <span className="text-[#627D98]">
                      {t.question_count} Qs · {t.duration_min} min
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[#0B1F3A]">{t.title}</h3>
                  {t.description ? (
                    <p className="mt-1.5 text-xs text-[#486581]">{t.description}</p>
                  ) : null}
                </div>
                <Link
                  href={`/mock-tests/exam/${t.slug}`}
                  className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#0D7A5F] px-4 text-xs font-semibold text-white hover:bg-[#095C47]"
                >
                  {t.owned || t.price_paise === 0 ? 'Start / Resume →' : 'View / Buy Test →'}
                </Link>
              </div>
            ))
          )}
        </div>
      ) : null}

      {/* 3. MY TESTS */}
      {tab === 'my_tests' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.myTests.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-[#627D98]">
              You have not started or purchased any tests yet.
            </div>
          ) : (
            data.myTests.map((t) => (
              <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="text-base font-bold text-[#0B1F3A]">{t.title}</h3>
                <p className="mt-1 text-xs text-[#627D98]">
                  Attempts: <strong>{t.attempts_count}</strong> · Official Score:{' '}
                  <strong>{t.official_score ?? '—'}</strong> · Best Score:{' '}
                  <strong>{t.best_score ?? '—'}</strong>
                </p>
                <div className="mt-4 flex gap-2">
                  <Link
                    href={`/mock-tests/exam/${t.slug}`}
                    className="min-h-[40px] inline-flex items-center rounded-full bg-[#0D7A5F] px-4 text-xs font-semibold text-white"
                  >
                    Open Test →
                  </Link>
                  <Link
                    href={`/mock-tests/exam/${t.slug}/leaderboard`}
                    className="min-h-[40px] inline-flex items-center rounded-full border border-slate-300 px-4 text-xs font-semibold text-[#0B1F3A]"
                  >
                    Rankings
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      ) : null}

      {/* 4. MY ATTEMPTS */}
      {tab === 'attempts' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <h3 className="text-base font-bold text-[#0B1F3A]">Attempt History ({attemptsTotal})</h3>
          {attempts.length === 0 ? (
            <p className="mt-4 text-sm text-[#627D98]">No attempts yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {attempts.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0B1F3A]">
                      {a.test_title} (Attempt #{a.attempt_no})
                    </p>
                    <p className="text-xs text-[#627D98]">
                      {a.ranked ? 'Official Ranked' : 'Practice'} · Status: {a.status} · Score:{' '}
                      <strong>{a.score ?? '—'}</strong>
                    </p>
                  </div>
                  <Link
                    href={
                      a.status === 'in_progress'
                        ? `/mock-tests/exam/${a.test_slug}`
                        : `/mock-tests/exam/${a.test_slug}/result/${a.id}`
                    }
                    className="min-h-[38px] inline-flex items-center rounded-full bg-[#0B1F3A] px-4 text-xs font-semibold text-white"
                  >
                    {a.status === 'in_progress' ? 'Resume' : 'View Result'}
                  </Link>
                </div>
              ))}
              {attemptsTotal > 20 ? (
                <div className="flex justify-between pt-2 text-xs">
                  <button
                    type="button"
                    disabled={attemptsPage <= 1}
                    onClick={() => setAttemptsPage((p) => Math.max(1, p - 1))}
                    className="rounded-full border border-slate-300 px-3 py-1.5 disabled:opacity-40"
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    disabled={attemptsPage * 20 >= attemptsTotal}
                    onClick={() => setAttemptsPage((p) => p + 1)}
                    className="rounded-full border border-slate-300 px-3 py-1.5 disabled:opacity-40"
                  >
                    Next →
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>
      ) : null}

      {/* 5. STUDY MATERIALS */}
      {tab === 'materials' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0B1F3A]">Study PDFs & Classes</h3>
            <div className="flex gap-2">
              <Link href="/pdfs" className="text-xs font-semibold text-[#0D7A5F] underline">
                Full PDF Library
              </Link>
              <Link href="/videos" className="text-xs font-semibold text-[#0D7A5F] underline">
                YouTube Classes
              </Link>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pdfResources.slice(0, 9).map((pdf) => (
              <a
                key={pdf.id}
                href={pdf.drive_url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-slate-200 bg-white p-4 hover:border-[#0D7A5F]"
              >
                <span className="text-[11px] font-semibold text-[#095C47]">{pdf.category}</span>
                <p className="mt-1 text-sm font-bold text-[#0B1F3A]">{pdf.title}</p>
              </a>
            ))}
          </div>
        </div>
      ) : null}

      {/* 6. RANKINGS */}
      {tab === 'rankings' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.availableTests.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div>
                <p className="text-sm font-bold text-[#0B1F3A]">{t.title}</p>
                <p className="text-xs text-[#627D98]">{t.question_count} Questions</p>
              </div>
              <Link
                href={`/mock-tests/exam/${t.slug}/leaderboard`}
                className="min-h-[40px] inline-flex items-center rounded-full bg-[#0D7A5F] px-4 text-xs font-semibold text-white"
              >
                Leaderboard →
              </Link>
            </div>
          ))}
        </div>
      ) : null}

      {/* 7. PAYMENTS */}
      {tab === 'payments' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-[#0B1F3A]">Payment History</h3>
          {data.orders.length === 0 ? (
            <p className="mt-3 text-sm text-[#627D98]">No payment orders yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {data.orders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0B1F3A]">{o.test_title}</p>
                    <p className="text-[#627D98]">Order: {o.id}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#0B1F3A]">₹{(o.amount_paise / 100).toFixed(2)}</p>
                    <p className="uppercase text-[#095C47]">{o.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* 8. PROFILE */}
      {tab === 'profile' ? (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
        >
          <h3 className="text-base font-bold text-[#0B1F3A]">Student Profile</h3>
          <p className="text-xs text-[#627D98]">
            Google Account: {data.profile.full_name} ({data.profile.email})
          </p>

          {profileMsg ? (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                profileMsg.ok ? 'bg-emerald-50 text-emerald-900' : 'bg-rose-50 text-rose-900'
              }`}
            >
              {profileMsg.text}
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              Leaderboard Nickname (Optional)
            </label>
            <input
              type="text"
              maxLength={40}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Shown on public leaderboard instead of full name"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              10-Digit Mobile Number (Required for Paid Checkout)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98XXXXXXXX"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-[44px] rounded-full bg-[#0D7A5F] px-6 text-sm font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      ) : null}
    </div>
  );
}
