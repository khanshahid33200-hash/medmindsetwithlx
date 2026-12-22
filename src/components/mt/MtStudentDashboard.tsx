'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createBrowserSupabaseClient } from '@/lib/supabase/browser';
import { MtTestCatalog, type MtCatalogItem } from '@/components/mt/MtTestCatalog';
import {
  BottomNavIcon,
  IconGoldStar,
  IconMockTests,
  IconOffers,
  IconPayHistory,
  IconProfile,
  IconStudyPdfs,
  IconSupport,
  IconTargetBullseye,
  IconTestsBadge,
  IconTrophy,
} from '@/components/mt/StudentDashboardIcons';
import { PDF_CATEGORIES, type PdfResource } from '@/types/database';

type SidebarTab = 'home' | 'tests' | 'materials' | 'payments' | 'profile';

interface StudentProfile {
  student_id: string;
  student_code: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  nickname: string | null;
  phone: string | null;
  dob: string | null;
  gender: string | null;
  state: string | null;
  city: string | null;
  created_at: string;
}

interface PurchasedTest {
  id: string;
  slug: string;
  title: string;
  category: string;
  purchase_date: string;
  purchase_type: 'Single' | 'Bundle';
  duration_min: number;
  question_count: number;
  max_marks: number;
  status: string;
  created_at?: string;
}

interface AvailableTest {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  duration_min: number;
  marks_correct: number;
  marks_negative: number;
  price_paise: number;
  payment_url: string | null;
  question_count: number;
  max_marks: number;
  isOffer?: boolean;
  created_at?: string;
}

interface StudentOffer {
  id: string;
  slug: string;
  title: string;
  description: string;
  price_paise: number;
  original_price_paise: number;
  tests: Array<{ id: string; title: string; price_paise: number }>;
  all_owned: boolean;
  created_at?: string;
}

interface RecentPerfRow {
  attempt_id: string;
  test_id: string;
  test_slug: string;
  test_title: string;
  attempt_date: string;
  marks_obtained: number;
  max_marks: number;
  percentage: number;
  rank: number | null;
  total_participants: number;
  ranked: boolean;
}

interface PaymentRow {
  id: string;
  transaction_id: string;
  order_id: string;
  product_name: string;
  purchase_type: string;
  original_amount_paise: number;
  discount_paise: number;
  amount_paise: number;
  payment_gateway: string;
  payment_method: string;
  status: string;
  raw_status: string;
  refund_amount_paise: number;
  refunded_at: string | null;
  created_at: string;
}

interface DashboardPayload {
  profile: StudentProfile;
  stats: {
    availableTestsCount: number;
    purchasedTestsCount: number;
    attemptedTestsCount: number;
    bestRank: number | null;
  };
  performance: {
    totalTestsAttempted: number;
    avgMarks: number;
    highestMarks: number;
    avgPercentage: number;
    overallAccuracy: number;
    totalQuestionsAttempted: number;
    correctAnswers: number;
    incorrectAnswers: number;
    unansweredQuestions: number;
  };
  recentTestPerformance: RecentPerfRow[];
  recentActivity: Array<{
    id: string;
    type: string;
    title: string;
    subtitle: string;
    timestamp: string;
  }>;
  activeAttempt: {
    attempt_id: string;
    test_slug: string;
    test_title: string;
    expires_at: string;
  } | null;
  purchasedTests: PurchasedTest[];
  availableTests: AvailableTest[];
  offers?: StudentOffer[];
  paymentHistory: PaymentRow[];
}

const SIDEBAR_ITEMS: Array<{ id: SidebarTab; label: string; shortLabel: string }> = [
  { id: 'home', label: 'HOME', shortLabel: 'Home' },
  { id: 'tests', label: 'MY MOCK TESTS', shortLabel: 'Tests' },
  { id: 'materials', label: 'STUDY MATERIAL', shortLabel: 'PDFs' },
  { id: 'payments', label: 'PAYMENT HISTORY', shortLabel: 'Payments' },
  { id: 'profile', label: 'PROFILE', shortLabel: 'Profile' },
];

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function getDriveDownloadUrl(driveUrl: string): string {
  const m = driveUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (m) return `https://drive.google.com/uc?export=download&id=${m[1]}`;
  return driveUrl;
}

export function MtStudentDashboard({
  pdfResources,
  initialOrderId = '',
}: {
  pdfResources: PdfResource[];
  initialOrderId?: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<SidebarTab>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DashboardPayload | null>(null);

  // Payment return / Buy Now state
  const [buyingTestId, setBuyingTestId] = useState<string | null>(null);
  const [phonePromptTest, setPhonePromptTest] = useState<AvailableTest | null>(null);
  const [checkoutPhone, setCheckoutPhone] = useState('');
  const [paymentBanner, setPaymentBanner] = useState<string | null>(null);
  const [selectedTx, setSelectedTx] = useState<PaymentRow | null>(null);

  // Study material search & filter
  const [pdfQuery, setPdfQuery] = useState('');
  const [pdfCategory, setPdfCategory] = useState('all');

  // Profile form
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/mt/student/dashboard');
      if (res.status === 401) {
        router.push('/login?next=/dashboard');
        return;
      }
      const json = (await res.json()) as DashboardPayload & { error?: { message: string } };
      if (!res.ok) {
        setError(json.error?.message || 'Could not load student dashboard.');
        return;
      }
      setData(json);
      setNickname(json.profile.nickname || '');
      setPhone(json.profile.phone || '');
      setCheckoutPhone(json.profile.phone || '');
      setDob(json.profile.dob || '');
      setGender(json.profile.gender || '');
      setStateName(json.profile.state || '');
      setCity(json.profile.city || '');
    } catch {
      setError('Network error loading dashboard.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch('/api/mt/student/dashboard');
        if (!active) return;
        if (res.status === 401) {
          router.push('/login?next=/dashboard');
          return;
        }
        const json = (await res.json()) as DashboardPayload & { error?: { message: string } };
        if (!res.ok) {
          setError(json.error?.message || 'Could not load student dashboard.');
          return;
        }
        setData(json);
        setNickname(json.profile.nickname || '');
        setPhone(json.profile.phone || '');
        setCheckoutPhone(json.profile.phone || '');
        setDob(json.profile.dob || '');
        setGender(json.profile.gender || '');
        setStateName(json.profile.state || '');
        setCity(json.profile.city || '');
      } catch {
        if (active) setError('Network error loading dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [router]);

  // Verify Cashfree return order_id if present (max 6 checks, 3s apart per PRD 9.6)
  useEffect(() => {
    if (!initialOrderId) return;
    let active = true;
    let checks = 0;

    async function pollOrder() {
      if (!active) return;
      checks += 1;
      setPaymentBanner('Confirming payment with Cashfree...');
      try {
        const res = await fetch(
          `/api/mt/payments/status?order_id=${encodeURIComponent(initialOrderId)}`
        );
        const json = (await res.json()) as { status?: string };
        if (json.status === 'paid') {
          setPaymentBanner('Payment confirmed! Your mock test is now unlocked below — click Attempt Test to begin.');
          setTab('tests');
          await loadDashboard();
          return;
        }
        if (json.status === 'failed' || json.status === 'expired') {
          setPaymentBanner(`Payment status: ${json.status}. You can retry from MY MOCK TESTS.`);
          await loadDashboard();
          return;
        }
      } catch {}

      if (checks < 6 && active) {
        setTimeout(() => void pollOrder(), 3000);
      } else if (active) {
        setPaymentBanner(
          'Payment is being confirmed. Refresh in a moment or check PAYMENT HISTORY.'
        );
      }
    }

    void pollOrder();
    return () => {
      active = false;
    };
  }, [initialOrderId, loadDashboard]);

  async function handleBuyNow(test: AvailableTest, explicitPhone?: string) {
    setBuyingTestId(test.id);
    setError(null);
    try {
      const res = await fetch('/api/mt/payments/create', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...(test.isOffer ? { bundle_id: test.id } : { test_id: test.id }),
          ...(explicitPhone ? { phone: explicitPhone } : {}),
        }),
      });
      const json = (await res.json()) as {
        order_id?: string | null;
        payment_session_id?: string | null;
        fallback_payment_url?: string | null;
        error?: { code: string; message: string };
      };

      if (res.status === 400 && json.error?.code === 'PHONE_REQUIRED') {
        setPhonePromptTest(test);
        setBuyingTestId(null);
        return;
      }

      if (!res.ok) {
        setError(json.error?.message || 'Could not initiate payment.');
        return;
      }

      setPhonePromptTest(null);

      // If Cashfree PG session ID is returned, open Cashfree JS SDK checkout; else open Payment Form
      if (json.payment_session_id) {
        const mode =
          process.env.NEXT_PUBLIC_CASHFREE_MODE === 'sandbox' ? 'sandbox' : 'production';
        const win = window as unknown as {
          Cashfree?: (cfg: { mode: string }) => {
            checkout: (opts: { paymentSessionId: string; redirectTarget: string }) => void;
          };
        };

        if (!win.Cashfree) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('SDK load failed'));
            document.head.appendChild(script);
          });
        }

        if (win.Cashfree) {
          const cf = win.Cashfree({ mode });
          await Promise.resolve(
            cf.checkout({
              paymentSessionId: json.payment_session_id,
              redirectTarget: '_self',
            })
          );
          return;
        }
      }

      setError('Could not load Cashfree checkout. Please try again.');
    } catch {
      setError('Could not open Cashfree payment checkout. Please try again.');
    } finally {
      setBuyingTestId(null);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch('/api/mt/student/profile', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          nickname,
          phone,
          dob,
          gender,
          state: stateName,
          city,
        }),
      });
      const json = (await res.json()) as {
        profile?: StudentProfile;
        error?: { message: string };
      };
      if (!res.ok || !json.profile) {
        setProfileMsg({ ok: false, text: json.error?.message || 'Could not update profile.' });
        return;
      }
      setData((prev) => (prev ? { ...prev, profile: json.profile! } : prev));
      setProfileMsg({ ok: true, text: 'Profile saved successfully.' });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLogout() {
    const supabase = createBrowserSupabaseClient();
    if (supabase) await supabase.auth.signOut();
    router.push('/login');
  }

  function downloadReceipt(tx: PaymentRow) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${tx.order_id}</title>
    <style>body{font-family:system-ui,sans-serif;padding:32px;color:#0B1F3A;max-width:600px;margin:auto}
    h1{font-size:20px;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin-top:20px}
    td{padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:14px}td:last-child{text-align:right;font-weight:600}</style></head>
    <body><h1>MED MINDSET WITH LX — Payment Receipt</h1><p>Order ID: ${tx.order_id}</p>
    <table>
      <tr><td>Transaction ID</td><td>${tx.transaction_id}</td></tr>
      <tr><td>Date</td><td>${formatDate(tx.created_at)}</td></tr>
      <tr><td>Student</td><td>${data?.profile.full_name || ''} (${data?.profile.email || ''})</td></tr>
      <tr><td>Product</td><td>${tx.product_name} (${tx.purchase_type})</td></tr>
      <tr><td>Original Amount</td><td>₹${(tx.original_amount_paise / 100).toFixed(2)} INR</td></tr>
      <tr><td>Discount</td><td>₹${(tx.discount_paise / 100).toFixed(2)} INR</td></tr>
      <tr><td>Final Amount Paid</td><td>₹${(tx.amount_paise / 100).toFixed(2)} INR</td></tr>
      <tr><td>Gateway</td><td>${tx.payment_gateway}</td></tr>
      <tr><td>Status</td><td>${tx.status}</td></tr>
    </table></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${tx.order_id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredPdfs = useMemo(() => {
    const q = pdfQuery.trim().toLowerCase();
    return pdfResources.filter((pdf) => {
      const catOk = pdfCategory === 'all' || pdf.category === pdfCategory;
      const qOk =
        !q ||
        pdf.title.toLowerCase().includes(q) ||
        pdf.description.toLowerCase().includes(q) ||
        pdf.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [pdfCategory, pdfQuery, pdfResources]);

  const firstName = useMemo(() => {
    const raw = data?.profile.nickname || data?.profile.full_name || 'Student';
    return raw.trim().split(/\s+/)[0] || 'Student';
  }, [data]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F8FB] p-6 lg:pl-72">
        <div className="mx-auto max-w-5xl animate-pulse space-y-5 pt-6">
          <div className="h-10 w-64 rounded-xl bg-slate-200" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 rounded-2xl bg-slate-200" />
            ))}
          </div>
          <div className="h-56 rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F8FB] p-4">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center">
          <p className="text-sm font-semibold text-rose-800">
            {error || 'Unable to load dashboard.'}
          </p>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="mt-4 rounded-full bg-[#0B1F3A] px-5 py-2 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EAF2FF] via-[#F4F8FF] to-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:justify-between lg:border-r lg:border-slate-200/80 lg:bg-white lg:p-5">
        <div>
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
              <Image
                src="/logo.png"
                alt="MED MINDSET WITH LX"
                width={36}
                height={36}
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#0F172A]">
                MED MINDSET WITH LX
              </p>
              <p className="text-[11px] font-semibold text-[#007AFF]">Student Portal</p>
            </div>
          </div>

          <nav className="mt-5 space-y-1.5" aria-label="Student Sidebar Navigation">
            {SIDEBAR_ITEMS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex min-h-[44px] w-full items-center rounded-xl px-4 text-left text-xs font-bold tracking-wide transition-colors ${
                    active
                      ? 'bg-[#007AFF] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          className="min-h-[44px] w-full rounded-xl border border-rose-200 bg-rose-50 px-4 text-left text-xs font-bold text-rose-700 hover:bg-rose-100"
        >
          LOGOUT
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="pb-24 lg:pb-12 lg:pl-64">
        {/* Top Personalized Header */}
        <header className="sticky top-0 z-20 border-b border-blue-100/80 bg-white/90 px-4 py-3.5 backdrop-blur-md sm:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white p-1 shadow-2xs lg:hidden">
                <Image
                  src="/logo.png"
                  alt="MED MINDSET WITH LX"
                  width={32}
                  height={32}
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
                  Welcome, {firstName}!
                </h1>
                <p className="text-[10px] font-bold tracking-widest text-[#007AFF] uppercase sm:text-xs">
                  MED MINDSET WITH LX · LEARN · PRACTICE · ACHIEVE
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden rounded-full bg-blue-50 px-3 py-1 font-mono text-[11px] font-bold text-[#0A2568] sm:inline-block">
                {data.profile.student_code}
              </span>
              <div
                title={data.profile.full_name}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0A2568] text-xs font-extrabold text-white shadow-2xs"
              >
                {(data.profile.full_name || 'S')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() || '')
                  .join('')}
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((p) => !p)}
                className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-[#0F172A] shadow-2xs lg:hidden"
              >
                Menu
              </button>
            </div>
          </div>

          {mobileMenuOpen ? (
            <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 lg:hidden">
              {SIDEBAR_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`block min-h-[40px] w-full rounded-lg px-3 text-left text-xs font-bold ${
                    tab === item.id ? 'bg-[#007AFF] text-white' : 'text-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setConfirmLogout(true);
                }}
                className="block min-h-[40px] w-full rounded-lg px-3 text-left text-xs font-bold text-rose-700"
              >
                LOGOUT
              </button>
            </div>
          ) : null}
        </header>

        <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8">
          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-900">
              {error}
            </div>
          ) : null}

          {paymentBanner ? (
            <div className="rounded-xl border border-[#BFE3D8] bg-[#EDF7F4] px-4 py-3 text-xs font-semibold text-[#095C47]">
              <p>{paymentBanner}</p>
              <p className="mt-1 font-medium text-[#243B53]">
                If your amount was deducted but the test is not activated, please make a new payment to unlock immediately — any extra deducted amount will be refunded.{' '}
                <a
                  href="https://wa.me/919587867559?text=Hi%20Med%20Mindset%20Support%2C%20my%20amount%20was%20deducted%20but%20test%20is%20not%20activated."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#0D7A5F] underline"
                >
                  Contact WhatsApp Support (+91 9587867559)
                </a>
              </p>
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* 1. HOME                                                        */}
          {/* ============================================================== */}
          {tab === 'home' ? (
            <div className="space-y-5">
              {/* 1. Hero Welcome Banner */}
              {data.activeAttempt ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-300 bg-amber-50 p-5 shadow-sm sm:p-6">
                  <div>
                    <p className="text-xs font-bold text-amber-900 uppercase">Exam in Progress</p>
                    <p className="mt-0.5 text-lg font-extrabold text-[#0F172A]">
                      {data.activeAttempt.test_title}
                    </p>
                  </div>
                  <Link
                    href={`/mock-tests/exam/${data.activeAttempt.test_slug}`}
                    className="min-h-[44px] inline-flex items-center rounded-full bg-[#007AFF] px-6 text-xs font-bold text-white shadow-sm hover:bg-[#0066D6]"
                  >
                    Resume Test →
                  </Link>
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0A2568] via-[#0E44A8] to-[#1A73E8] p-5 text-white shadow-md sm:p-7">
                  <div className="flex items-center justify-between gap-4">
                    <div className="max-w-xl">
                      <p className="text-sm font-medium text-blue-100">Hello,</p>
                      <h2 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                        {data.profile.full_name || firstName}
                      </h2>
                      <p className="mt-2 text-xs leading-relaxed text-blue-100 sm:text-sm">
                        Keep Learning. Keep Improving.{' '}
                        <span className="font-bold text-amber-300">Crack NORCET</span> with Confidence!
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab('tests')}
                        className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-full bg-white px-5 text-xs font-extrabold text-[#0A2568] shadow-sm transition hover:bg-blue-50"
                      >
                        Let&apos;s Start →
                      </button>
                    </div>
                    <div className="hidden shrink-0 sm:flex sm:h-28 sm:w-28 sm:items-center sm:justify-center sm:rounded-3xl sm:bg-white/10 sm:backdrop-blur-xs">
                      <svg
                        viewBox="0 0 64 64"
                        fill="none"
                        className="h-16 w-16 text-white"
                        aria-hidden="true"
                      >
                        <rect x="26" y="10" width="12" height="32" rx="4" fill="#60A5FA" />
                        <rect x="16" y="20" width="32" height="12" rx="4" fill="#60A5FA" />
                        <rect x="12" y="44" width="40" height="10" rx="3" fill="white" fillOpacity="0.9" />
                      </svg>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. 6-Card Colorful Interactive Quick Navigation Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                {[
                  {
                    title: 'Mock Tests',
                    sub: 'Attempt & Analyze',
                    cardCls:
                      'border-blue-200/80 bg-gradient-to-br from-white via-white to-blue-50/70 hover:border-blue-400',
                    icon: <IconMockTests className="h-10 w-10 drop-shadow-xs" />,
                    chevronCls: 'bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white',
                    onClick: () => setTab('tests'),
                  },
                  {
                    title: 'Study PDFs',
                    sub: 'Notes & Answer Keys',
                    cardCls:
                      'border-emerald-200/80 bg-gradient-to-br from-white via-white to-emerald-50/70 hover:border-emerald-400',
                    icon: <IconStudyPdfs className="h-10 w-10 drop-shadow-xs" />,
                    chevronCls:
                      'bg-emerald-100 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white',
                    onClick: () => setTab('materials'),
                  },
                  {
                    title: 'Pay History',
                    sub: 'View Transactions',
                    cardCls:
                      'border-indigo-200/80 bg-gradient-to-br from-white via-white to-indigo-50/70 hover:border-indigo-400',
                    icon: <IconPayHistory className="h-10 w-10 drop-shadow-xs" />,
                    chevronCls:
                      'bg-indigo-100 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white',
                    onClick: () => setTab('payments'),
                  },
                  {
                    title: 'Profile',
                    sub: 'Manage Account',
                    cardCls:
                      'border-sky-200/80 bg-gradient-to-br from-white via-white to-sky-50/70 hover:border-sky-400',
                    icon: <IconProfile className="h-10 w-10 drop-shadow-xs" />,
                    chevronCls: 'bg-sky-100 text-sky-700 group-hover:bg-sky-600 group-hover:text-white',
                    onClick: () => setTab('profile'),
                  },
                  {
                    title: 'Offers',
                    sub: 'Unlock Combo Deals',
                    cardCls:
                      'border-amber-200/80 bg-gradient-to-br from-white via-white to-amber-50/80 hover:border-amber-400',
                    icon: <IconOffers className="h-10 w-10 drop-shadow-xs" />,
                    chevronCls:
                      'bg-amber-100 text-amber-800 group-hover:bg-amber-500 group-hover:text-white',
                    onClick: () => setTab('tests'),
                  },
                ].map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={card.onClick}
                    className={`group flex flex-col justify-between rounded-2xl border p-3.5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] sm:p-4 ${card.cardCls}`}
                  >
                    <div className="transition-transform duration-200 group-hover:scale-105">
                      {card.icon}
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-[#0F172A]">
                          {card.title}
                        </p>
                        <p className="truncate text-[11px] font-medium text-slate-500">
                          {card.sub}
                        </p>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${card.chevronCls}`}
                      >
                        ›
                      </span>
                    </div>
                  </button>
                ))}

                <a
                  href="https://wa.me/919587867559?text=Hi%20Med%20Mindset%20Support%2C%20I%20need%20help%20with%20my%20mock%20test."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-2xl border border-teal-200/80 bg-gradient-to-br from-white via-white to-teal-50/80 p-3.5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md active:scale-[0.98] sm:p-4"
                >
                  <div className="transition-transform duration-200 group-hover:scale-105">
                    <IconSupport className="h-10 w-10 drop-shadow-xs" />
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-[#0F172A]">Support</p>
                      <p className="truncate text-[11px] font-medium text-slate-500">
                        Get Help Anytime
                      </p>
                    </div>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-700 transition group-hover:bg-teal-600 group-hover:text-white">
                      ›
                    </span>
                  </div>
                </a>
              </div>

              {/* 3. 4-Metric Horizontal Stats Strip */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-blue-100/90 bg-white p-4 shadow-sm sm:grid-cols-4 sm:divide-x sm:divide-slate-100">
                <div className="flex flex-col items-center justify-center text-center">
                  <div className="relative flex h-14 w-14 items-center justify-center">
                    <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                      <circle cx="28" cy="28" r="24" fill="none" stroke="#E2E8F0" strokeWidth="5" />
                      <circle
                        cx="28"
                        cy="28"
                        r="24"
                        fill="none"
                        stroke="#1A73E8"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray="150.8"
                        strokeDashoffset={
                          150.8 -
                          (150.8 * Math.min(100, Math.max(0, data.performance.overallAccuracy))) /
                            100
                        }
                      />
                    </svg>
                    <span className="absolute text-xs font-extrabold text-[#0F172A]">
                      {data.performance.overallAccuracy}%
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-slate-500">Accuracy</p>
                </div>

                <div className="flex flex-col items-center justify-center text-center sm:pl-3">
                  <IconTestsBadge className="h-7 w-7" />
                  <p className="mt-1.5 text-base font-extrabold text-[#0F172A]">
                    {data.stats.attemptedTestsCount}/
                    {data.stats.availableTestsCount + data.stats.purchasedTestsCount}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">Tests Attempted</p>
                </div>

                <div className="flex flex-col items-center justify-center text-center sm:pl-3">
                  <IconGoldStar className="h-7 w-7" />
                  <p className="mt-1.5 text-base font-extrabold text-[#0F172A]">
                    {data.performance.highestMarks}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">Highest Score</p>
                </div>

                <div className="flex flex-col items-center justify-center text-center sm:pl-3">
                  <IconTrophy className="h-7 w-7" />
                  <p className="mt-1.5 text-base font-extrabold text-[#0E44A8]">
                    {data.stats.bestRank ? `#${data.stats.bestRank}` : '—'}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">Best Rank</p>
                </div>
              </div>

              {/* 4. Featured / Next Test Spotlight Banner */}
              {(() => {
                const featuredUnlocked = data.purchasedTests[0];
                const featuredAvail =
                  data.availableTests.find((t) => t.category !== 'NORCET PYQ') ??
                  data.availableTests[0];
                const spotlight = featuredUnlocked ?? featuredAvail;
                if (!spotlight) return null;
                const isUnlocked = Boolean(featuredUnlocked);
                return (
                  <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0A2568] via-[#0E44A8] to-[#1A73E8] p-5 text-white shadow-md sm:p-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <span className="inline-block rounded-lg bg-white/15 px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase">
                          {isUnlocked ? 'Unlocked & Ready' : 'Featured Mock Test'}
                        </span>
                        <h3 className="mt-2 text-lg font-extrabold tracking-tight sm:text-xl">
                          {spotlight.title}
                        </h3>
                        <p className="mt-1 text-xs text-blue-100">
                          {spotlight.question_count} Questions · {spotlight.duration_min} Mins ·{' '}
                          {spotlight.max_marks} Marks
                        </p>
                        <div className="mt-4">
                          {isUnlocked ? (
                            <Link
                              href={`/mock-tests/exam/${spotlight.slug}`}
                              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-white px-6 text-xs font-extrabold text-[#0A2568] shadow-sm transition hover:bg-blue-50 active:scale-[0.98]"
                            >
                              Start Now →
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setTab('tests')}
                              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-white px-6 text-xs font-extrabold text-[#0A2568] shadow-sm transition hover:bg-blue-50 active:scale-[0.98]"
                            >
                              Unlock &amp; Start →
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="hidden shrink-0 sm:block">
                        <IconTargetBullseye className="h-24 w-24 drop-shadow-md" />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 5. Special Offers Banner */}
              {(data.offers ?? []).length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-gradient-to-r from-[#FFF7DF] via-[#FFFDF5] to-[#FDE68A]/50 p-4 shadow-sm sm:px-6">
                  <div className="flex items-center gap-3">
                    <span className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-3 py-1 text-[10px] font-extrabold tracking-wide text-[#0A2568] uppercase shadow-2xs">
                      Special Offer
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#0F172A] sm:text-sm">
                        {data.offers![0].title} — ₹{Math.round(data.offers![0].price_paise / 100)}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Unlock all {data.offers![0].tests.length} papers together in one bundle
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('tests')}
                    className="inline-flex min-h-[38px] shrink-0 items-center rounded-full bg-[#0A2568] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#0E44A8] active:scale-[0.98]"
                  >
                    Explore Offers →
                  </button>
                </div>
              ) : null}

              {/* Ready to Attempt (Top Unlocked Tests) */}
              {data.purchasedTests.length > 0 ? (
                <div className="rounded-2xl border border-[#007AFF]/25 bg-white p-5 shadow-2xs sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-extrabold text-[#0F172A]">
                        Ready to Attempt ({data.purchasedTests.length} Unlocked)
                      </h2>
                      <p className="text-xs text-slate-500">
                        Jump straight into your purchased or bundle-unlocked mock tests.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('tests')}
                      className="text-xs font-bold text-[#007AFF] hover:underline"
                    >
                      View All Tests →
                    </button>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {data.purchasedTests.slice(0, 4).map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F8F9FB] p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#0F172A]">{t.title}</p>
                          <p className="text-[11px] font-medium text-slate-500">
                            {t.question_count} Qs · {t.duration_min} Mins · {t.purchase_type}
                          </p>
                        </div>
                        <Link
                          href={`/mock-tests/exam/${t.slug}`}
                          className="shrink-0 rounded-full bg-[#007AFF] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#0066D6]"
                        >
                          Start →
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* B. Test Performance and Ranking (Important Results on Top) */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
                <h2 className="text-base font-extrabold text-[#0F172A]">
                  Recent Results &amp; Rankings
                </h2>
                {data.recentTestPerformance.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    You haven&apos;t completed any mock tests yet. Visit{' '}
                    <button
                      type="button"
                      onClick={() => setTab('tests')}
                      className="font-semibold text-[#007AFF] underline"
                    >
                      MY MOCK TESTS
                    </button>{' '}
                    to start.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                          <th className="px-2 py-2.5">Test Name</th>
                          <th className="px-2 py-2.5">Date</th>
                          <th className="px-2 py-2.5">Marks</th>
                          <th className="px-2 py-2.5">%</th>
                          <th className="px-2 py-2.5">Rank</th>
                          <th className="px-2 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.recentTestPerformance.map((row) => (
                          <tr key={row.attempt_id}>
                            <td className="px-2 py-3 font-semibold text-[#0F172A]">
                              {row.test_title}
                            </td>
                            <td className="px-2 py-3 text-slate-500">
                              {formatDate(row.attempt_date)}
                            </td>
                            <td className="px-2 py-3 font-semibold">
                              {row.marks_obtained} / {row.max_marks}
                            </td>
                            <td className="px-2 py-3">{row.percentage}%</td>
                            <td className="px-2 py-3 font-bold text-[#007AFF]">
                              {row.ranked && row.rank
                                ? `#${row.rank} / ${row.total_participants}`
                                : 'Practice'}
                            </td>
                            <td className="px-2 py-3 text-right">
                              <div className="inline-flex flex-wrap justify-end gap-1.5">
                                <Link
                                  href={`/mock-tests/exam/${row.test_slug}/result/${row.attempt_id}`}
                                  className="inline-flex rounded-full bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                                >
                                  View Result
                                </Link>
                                <Link
                                  href={`/mock-tests/exam/${row.test_slug}/leaderboard`}
                                  className="inline-flex rounded-full border border-[#007AFF]/30 bg-[#007AFF]/5 px-3 py-1.5 text-xs font-semibold text-[#007AFF] hover:bg-[#007AFF]/10"
                                >
                                  Leaderboard
                                </Link>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* C. Performance Overview */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-[#0F172A]">Performance Overview</h2>
                  <span className="rounded-full bg-[#007AFF]/10 px-3 py-1 text-xs font-bold text-[#007AFF]">
                    Accuracy: {data.performance.overallAccuracy}%
                  </span>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#007AFF] transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, data.performance.overallAccuracy))}%` }}
                  />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  <div className="rounded-xl bg-[#F8F9FB] p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Total Attempted</p>
                    <p className="mt-1 text-lg font-bold">{data.performance.totalTestsAttempted}</p>
                  </div>
                  <div className="rounded-xl bg-[#F8F9FB] p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Average Marks</p>
                    <p className="mt-1 text-lg font-bold">{data.performance.avgMarks}</p>
                  </div>
                  <div className="rounded-xl bg-[#F8F9FB] p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Highest Marks</p>
                    <p className="mt-1 text-lg font-bold">{data.performance.highestMarks}</p>
                  </div>
                  <div className="rounded-xl bg-[#F8F9FB] p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Avg Percentage</p>
                    <p className="mt-1 text-lg font-bold">{data.performance.avgPercentage}%</p>
                  </div>
                  <div className="rounded-xl bg-[#F8F9FB] p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Overall Accuracy</p>
                    <p className="mt-1 text-lg font-bold">{data.performance.overallAccuracy}%</p>
                  </div>
                  <div className="rounded-xl bg-[#F8F9FB] p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Qs Attempted</p>
                    <p className="mt-1 text-lg font-bold">
                      {data.performance.totalQuestionsAttempted}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-3.5">
                    <p className="text-[11px] font-medium text-emerald-700">Correct Answers</p>
                    <p className="mt-1 text-lg font-bold text-emerald-900">
                      {data.performance.correctAnswers}
                    </p>
                  </div>
                  <div className="rounded-xl bg-rose-50 p-3.5">
                    <p className="text-[11px] font-medium text-rose-700">Incorrect Answers</p>
                    <p className="mt-1 text-lg font-bold text-rose-900">
                      {data.performance.incorrectAnswers}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8F9FB] p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Unanswered</p>
                    <p className="mt-1 text-lg font-bold">{data.performance.unansweredQuestions}</p>
                  </div>
                </div>
              </div>

              {/* D. Recent Activity */}
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="text-base font-bold text-[#0B1F3A]">Recent Activity</h2>
                  {data.recentActivity.length === 0 ? (
                    <p className="mt-3 text-sm text-[#627D98]">No recent activity yet.</p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {data.recentActivity.map((act) => (
                        <div
                          key={act.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                        >
                          <div>
                            <span className="font-bold text-[#0D7A5F] uppercase">{act.type}</span> ·{' '}
                            <span className="font-semibold text-[#0B1F3A]">{act.title}</span>
                            <p className="text-[#627D98]">{act.subtitle}</p>
                          </div>
                          <span className="shrink-0 text-[11px] text-[#627D98]">
                            {formatDate(act.timestamp)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#0B1F3A]">Recent Study Materials</h2>
                    <button
                      type="button"
                      onClick={() => setTab('materials')}
                      className="text-xs font-semibold text-[#0D7A5F] underline"
                    >
                      All PDFs →
                    </button>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {pdfResources.slice(0, 4).map((pdf) => (
                      <a
                        key={pdf.id}
                        href={pdf.drive_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs hover:border-[#0D7A5F]"
                      >
                        <p className="font-semibold text-[#0B1F3A]">{pdf.title}</p>
                        <p className="text-[#627D98]">
                          {pdf.category} · {formatDate(pdf.created_at)}
                        </p>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* 2. MY MOCK TESTS                                               */}
          {/* ============================================================== */}
          {tab === 'tests' ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
                <span className="font-bold">Payment Help:</span> If your amount was deducted but the test is not activated,{' '}
                <span className="font-semibold">please make a new payment</span> to unlock immediately — the deducted amount will be refunded. Need help?{' '}
                <a
                  href="https://wa.me/919587867559?text=Hi%20Med%20Mindset%20Support%2C%20my%20amount%20was%20deducted%20but%20test%20is%20not%20activated."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#0D7A5F] underline"
                >
                  WhatsApp Support (+91 9587867559)
                </a>
              </div>
              <MtTestCatalog
                items={[
                  ...data.purchasedTests.map(
                    (t): MtCatalogItem => ({
                      id: t.id,
                      slug: t.slug,
                      title: t.title,
                      category: t.category,
                      duration_min: t.duration_min,
                      question_count: t.question_count,
                      max_marks: t.max_marks,
                      price_paise: 0,
                      status: t.status,
                      owned: true,
                      purchase_type: t.purchase_type,
                      purchase_date: t.purchase_date,
                      created_at: t.created_at,
                      attempted: data.recentTestPerformance.some((r) => r.test_id === t.id),
                    })
                  ),
                  ...data.availableTests.map(
                    (t): MtCatalogItem => ({
                      id: t.id,
                      slug: t.slug,
                      title: t.title,
                      category: t.category,
                      description: t.description,
                      duration_min: t.duration_min,
                      question_count: t.question_count,
                      max_marks: t.max_marks,
                      price_paise: t.price_paise,
                      status: 'published',
                      owned: false,
                      created_at: t.created_at,
                      attempted: data.recentTestPerformance.some((r) => r.test_id === t.id),
                    })
                  ),
                  ...(data.offers ?? []).map(
                    (o): MtCatalogItem => ({
                      id: o.id,
                      slug: o.slug,
                      title: o.title,
                      category: 'NORCET PYQ',
                      description: o.description,
                      duration_min: 90,
                      question_count: o.tests.length,
                      max_marks: 0,
                      price_paise: o.price_paise,
                      status: 'published',
                      owned: o.all_owned,
                      created_at: o.created_at,
                      isBundle: true,
                      bundleTests: o.tests,
                    })
                  ),
                ]}
                heading="My Mock Tests &"
                highlightWord="Live"
                subtitle="Attempt your unlocked mock tests, unlock new papers or the NORCET PYQ Bundle, and compare your all-India ranking."
                showAttemptedTab
                showPurchasedFilter
                buyingTestId={buyingTestId}
                onBuyTest={(item) => {
                  if (item.isBundle) {
                    const offer = (data.offers ?? []).find((o) => o.id === item.id);
                    if (offer) {
                      void handleBuyNow({
                        id: offer.id,
                        slug: offer.slug,
                        title: offer.title,
                        category: 'Offer',
                        description: offer.description,
                        duration_min: 0,
                        marks_correct: 0,
                        marks_negative: 0,
                        price_paise: offer.price_paise,
                        payment_url: null,
                        question_count: offer.tests.length,
                        max_marks: 0,
                        isOffer: true,
                      });
                    }
                    return;
                  }
                  const found = data.availableTests.find((a) => a.id === item.id);
                  if (found) void handleBuyNow(found);
                }}
                emptyMessage="No mock tests match your search or filter."
              />
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* 3. STUDY MATERIAL                                              */}
          {/* ============================================================== */}
          {tab === 'materials' ? (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <input
                  type="search"
                  value={pdfQuery}
                  onChange={(e) => setPdfQuery(e.target.value)}
                  placeholder="Search study PDFs by title..."
                  className="w-full rounded-full border border-slate-300 px-4 py-2 text-sm sm:max-w-sm"
                />
                <select
                  value={pdfCategory}
                  onChange={(e) => setPdfCategory(e.target.value)}
                  className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3A]"
                >
                  <option value="all">All Categories</option>
                  {PDF_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {filteredPdfs.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-[#627D98]">
                  No study PDFs match your search.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredPdfs.map((pdf) => (
                    <div
                      key={pdf.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="rounded-full bg-[#EDF7F4] px-2.5 py-0.5 font-semibold text-[#095C47]">
                            {pdf.category}
                          </span>
                          <span className="text-[#627D98]">{formatDate(pdf.created_at)}</span>
                        </div>
                        <h3 className="mt-3 text-base font-bold text-[#0B1F3A]">📄 {pdf.title}</h3>
                        {pdf.description ? (
                          <p className="mt-1.5 text-xs text-[#486581]">{pdf.description}</p>
                        ) : null}
                      </div>
                      <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                        <a
                          href={pdf.drive_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 rounded-full bg-[#0D7A5F] px-3 py-2 text-center text-xs font-semibold text-white"
                        >
                          View PDF
                        </a>
                        <a
                          href={getDriveDownloadUrl(pdf.drive_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 rounded-full border border-slate-300 px-3 py-2 text-center text-xs font-semibold text-[#0B1F3A]"
                        >
                          Download PDF
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* 4. PAYMENT HISTORY                                             */}
          {/* ============================================================== */}
          {tab === 'payments' ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-bold text-[#0B1F3A]">
                Payment History ({data.paymentHistory.length})
              </h2>
              {data.paymentHistory.length === 0 ? (
                <p className="mt-3 text-sm text-[#627D98]">No transactions found yet.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-semibold text-[#627D98] uppercase">
                        <th className="px-2 py-2.5">Date</th>
                        <th className="px-2 py-2.5">Product</th>
                        <th className="px-2 py-2.5">Order ID</th>
                        <th className="px-2 py-2.5">Final Paid</th>
                        <th className="px-2 py-2.5">Status</th>
                        <th className="px-2 py-2.5 text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.paymentHistory.map((tx) => (
                        <tr key={tx.id}>
                          <td className="px-2 py-3 text-[#627D98]">{formatDate(tx.created_at)}</td>
                          <td className="px-2 py-3 font-semibold">
                            {tx.product_name}
                            <span className="block text-[11px] font-normal text-[#627D98]">
                              {tx.purchase_type} · {tx.payment_gateway}
                            </span>
                          </td>
                          <td className="px-2 py-3 font-mono text-xs">{tx.order_id}</td>
                          <td className="px-2 py-3 font-bold">
                            ₹{(tx.amount_paise / 100).toFixed(2)}
                          </td>
                          <td className="px-2 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                tx.status === 'Successful'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : tx.status === 'Failed'
                                    ? 'bg-rose-100 text-rose-800'
                                    : tx.status.includes('Refund')
                                      ? 'bg-purple-100 text-purple-800'
                                      : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td className="px-2 py-3 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => setSelectedTx(tx)}
                              className="text-xs font-semibold text-[#0D7A5F] underline"
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadReceipt(tx)}
                              className="text-xs font-semibold text-[#0B1F3A] underline"
                            >
                              Receipt
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* 5. PROFILE                                                     */}
          {/* ============================================================== */}
          {tab === 'profile' ? (
            <form
              onSubmit={handleSaveProfile}
              className="max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-5">
                {data.profile.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={data.profile.avatar_url}
                    alt={data.profile.full_name}
                    className="h-16 w-16 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0B1F3A] text-lg font-bold text-[#E7D4A5]">
                    {firstName[0]}
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-bold text-[#0B1F3A]">{data.profile.full_name}</h2>
                  <p className="text-xs text-[#627D98]">{data.profile.email}</p>
                  <p className="mt-1 text-xs font-semibold text-[#0D7A5F]">
                    Student ID: {data.profile.student_code} · Joined{' '}
                    {formatDate(data.profile.created_at)}
                  </p>
                </div>
              </div>

              {profileMsg ? (
                <div
                  className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
                    profileMsg.ok ? 'bg-emerald-50 text-emerald-900' : 'bg-rose-50 text-rose-900'
                  }`}
                >
                  {profileMsg.text}
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#243B53]">
                    Google Email (Read-Only)
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={data.profile.email}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-[#627D98]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#243B53]">
                    Leaderboard Nickname
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#243B53]">
                    Mobile Number (10 Digits)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#243B53]">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#243B53]">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Select</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#243B53]">State</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="e.g., Uttar Pradesh"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#243B53]">City</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Lucknow"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="min-h-[44px] rounded-full bg-[#0D7A5F] px-6 text-sm font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmLogout(true)}
                  className="min-h-[44px] rounded-full border border-rose-300 px-5 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Logout
                </button>
              </div>
            </form>
          ) : null}
        </main>
      </div>

      {/* Mobile Compact Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white lg:hidden"
        aria-label="Mobile Student Navigation"
      >
        {SIDEBAR_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[52px] text-[11px] font-bold ${
              tab === item.id ? 'bg-[#EDF7F4] text-[#0D7A5F]' : 'text-[#486581]'
            }`}
          >
            {item.shortLabel}
          </button>
        ))}
      </nav>

      {/* Phone Prompt Modal for Cashfree Checkout */}
      {phonePromptTest ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-[#0B1F3A]">Enter Mobile Number</h3>
            <p className="mt-1 text-xs text-[#486581]">
              Cashfree requires a 10-digit Indian mobile number to create your ₹
              {(phonePromptTest.price_paise / 100).toFixed(0)} checkout order.
            </p>
            <input
              type="tel"
              value={checkoutPhone}
              onChange={(e) => setCheckoutPhone(e.target.value)}
              placeholder="98XXXXXXXX"
              className="mt-4 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPhonePromptTest(null)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleBuyNow(phonePromptTest, checkoutPhone)}
                className="rounded-full bg-[#0D7A5F] px-5 py-2 text-xs font-semibold text-white"
              >
                Continue to Pay
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Transaction Details Modal */}
      {selectedTx ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#0B1F3A]">Transaction Details</h3>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#627D98]">Transaction ID</dt>
                <dd className="font-mono font-semibold">{selectedTx.transaction_id}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#627D98]">Order ID</dt>
                <dd className="font-mono font-semibold">{selectedTx.order_id}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#627D98]">Product</dt>
                <dd className="font-semibold">
                  {selectedTx.product_name} ({selectedTx.purchase_type})
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#627D98]">Original / Discount / Paid</dt>
                <dd className="font-semibold">
                  ₹{(selectedTx.original_amount_paise / 100).toFixed(2)} / ₹
                  {(selectedTx.discount_paise / 100).toFixed(2)} / ₹
                  {(selectedTx.amount_paise / 100).toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#627D98]">Status</dt>
                <dd className="font-bold">{selectedTx.status}</dd>
              </div>
              {selectedTx.refund_amount_paise > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-[#627D98]">Refunded</dt>
                  <dd className="font-semibold">
                    ₹{(selectedTx.refund_amount_paise / 100).toFixed(2)} (
                    {formatDate(selectedTx.refunded_at)})
                  </dd>
                </div>
              ) : null}
            </dl>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => downloadReceipt(selectedTx)}
                className="rounded-full bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white"
              >
                Download Receipt
              </button>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Logout Confirmation Dialog */}
      {confirmLogout ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-[#0B1F3A]">Confirm Logout</h3>
            <p className="mt-1.5 text-sm text-[#486581]">
              Are you sure you want to sign out of your Student Dashboard?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white"
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {/* Mobile Translucent Bottom App Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/90 px-2 py-1.5 backdrop-blur-lg lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {[
            { id: 'home' as const, label: 'Home' },
            { id: 'tests' as const, label: 'Tests' },
            { id: 'materials' as const, label: 'PDFs' },
            { id: 'payments' as const, label: 'Payments' },
            { id: 'profile' as const, label: 'Profile' },
          ].map((navItem) => {
            const active = tab === navItem.id;
            return (
              <button
                key={navItem.id}
                type="button"
                onClick={() => setTab(navItem.id)}
                className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold transition ${
                  active ? 'bg-[#007AFF]/10 text-[#007AFF]' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <BottomNavIcon id={navItem.id} active={active} />
                <span className="mt-1">{navItem.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
