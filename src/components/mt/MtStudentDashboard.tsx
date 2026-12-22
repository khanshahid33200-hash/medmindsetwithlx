'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createBrowserSupabaseClient } from '@/lib/supabase/browser';
import { MtTestCatalog, type MtCatalogItem } from '@/components/mt/MtTestCatalog';
import {
  ArrowRight,
  Bell,
  BookOpen,
  ChevronRight,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Gift,
  Home,
  LogOut,
  Menu,
  Play,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { AnimatedToggle } from '@/components/ui/AnimatedToggle';
import { ExpandableSearch } from '@/components/ui/ExpandableSearch';
import { HoldToConfirm } from '@/components/ui/HoldToConfirm';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { OriginAwareMenu } from '@/components/ui/OriginAwareMenu';
import { ProgressButton } from '@/components/ui/ProgressButton';
import { SkeletonBlock, SkeletonHandoff } from '@/components/ui/SkeletonHandoff';
import { VelocityTiltCard } from '@/components/ui/VelocityTiltCard';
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
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [examFocusMode, setExamFocusMode] = useState(true);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem('mm_focus_mode');
        if (saved !== null) setExamFocusMode(saved === '1');
      } catch {}
    });
  }, []);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DashboardPayload | null>(null);

  // Lazy-loaded sections (only fetched when user clicks or opens tab)
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [paymentsLoaded, setPaymentsLoaded] = useState(false);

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

  const loadHistory = useCallback(async () => {
    if (loadingHistory || historyLoaded) return;
    setLoadingHistory(true);
    try {
      const res = await fetch('/api/mt/student/dashboard?section=history');
      if (!res.ok) return;
      const json = (await res.json()) as {
        bestRank: number | null;
        performance: DashboardPayload['performance'];
        recentTestPerformance: DashboardPayload['recentTestPerformance'];
      };
      setData((prev) =>
        prev
          ? {
              ...prev,
              stats: { ...prev.stats, bestRank: json.bestRank },
              performance: json.performance,
              recentTestPerformance: json.recentTestPerformance,
            }
          : prev
      );
      setHistoryLoaded(true);
    } catch {
      setError('Could not load test history. Please try again.');
    } finally {
      setLoadingHistory(false);
    }
  }, [loadingHistory, historyLoaded]);

  useEffect(() => {
    if (tab !== 'payments' || !data || paymentsLoaded) return;
    let active = true;
    async function fetchPayments() {
      try {
        const res = await fetch('/api/mt/student/dashboard?section=payments');
        if (!active || !res.ok) return;
        const json = (await res.json()) as { paymentHistory: PaymentRow[] };
        if (!active) return;
        setData((prev) => (prev ? { ...prev, paymentHistory: json.paymentHistory } : prev));
        setPaymentsLoaded(true);
      } catch {
        if (active) setError('Could not load payment history. Please try again.');
      }
    }
    void fetchPayments();
    return () => {
      active = false;
    };
  }, [tab, data, paymentsLoaded]);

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
          <div className="h-32 rounded-2xl bg-gradient-to-r from-blue-200/70 to-indigo-200/70" />
          <div className="h-24 rounded-2xl bg-blue-100/80" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-28 rounded-2xl bg-white/90 shadow-xs" />
            ))}
          </div>
          <div className="h-24 rounded-2xl bg-white/90" />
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
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#DCEAFF_0%,_#F1F6FD_45%,_#F8FAFC_100%)] text-[#0F172A]">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:justify-between lg:border-r lg:border-blue-100/80 lg:bg-white/95 lg:p-5 lg:backdrop-blur-md">
        <div>
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white p-1.5 shadow-2xs">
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
              <p className="text-[10px] font-bold tracking-wider text-[#007AFF] uppercase">
                Learn · Practice · Achieve
              </p>
            </div>
          </div>

          <nav className="mt-5 space-y-1.5" aria-label="Student Sidebar Navigation">
            {SIDEBAR_ITEMS.map((item) => {
              const active = tab === item.id;
              const NavIcon =
                item.id === 'home'
                  ? Home
                  : item.id === 'tests'
                    ? ClipboardList
                    : item.id === 'materials'
                      ? BookOpen
                      : item.id === 'payments'
                        ? CreditCard
                        : User;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-left text-xs font-bold tracking-wide transition-all ${
                    active
                      ? 'bg-gradient-to-r from-[#0A2568] to-[#1A73E8] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-blue-50/70 hover:text-[#0A2568]'
                  }`}
                >
                  <NavIcon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-left text-xs font-bold text-rose-700 transition hover:bg-rose-100"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>LOGOUT</span>
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="pb-24 lg:pb-12 lg:pl-64">
        {/* Top App Header */}
        <header className="sticky top-0 z-20 border-b border-blue-100/70 bg-white/85 px-4 py-3 backdrop-blur-lg sm:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            {/* Mobile Brand Lockup */}
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white p-1 shadow-2xs">
                <Image
                  src="/logo.png"
                  alt="MED MINDSET WITH LX"
                  width={32}
                  height={32}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold tracking-tight text-[#0A2568]">
                  Med Mindset with LX
                </p>
                <p className="text-[9px] font-bold tracking-[0.16em] text-[#1A73E8] uppercase">
                  Learn · Practice · Achieve
                </p>
              </div>
            </div>

            {/* Desktop Personalized Greeting */}
            <div className="hidden lg:block">
              <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
                Welcome, {firstName}!
              </h1>
              <p className="text-[11px] font-bold tracking-wider text-[#007AFF] uppercase">
                MED MINDSET WITH LX · Student Portal
              </p>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden rounded-full border border-blue-100 bg-blue-50/80 px-3 py-1 font-mono text-[11px] font-bold text-[#0A2568] sm:inline-block">
                {data.profile.student_code}
              </span>
              <button
                type="button"
                onClick={() => setTab('tests')}
                aria-label="View available tests"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-700 shadow-2xs transition hover:border-blue-300 hover:text-[#0A2568]"
              >
                <Bell className="h-4 w-4" />
                {data.stats.availableTestsCount > 0 ? (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white ring-2 ring-white">
                    {data.stats.availableTestsCount}
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                onClick={() => setTab('profile')}
                title={data.profile.full_name}
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#0A2568] to-[#1A73E8] text-xs font-extrabold text-white shadow-sm ring-2 ring-blue-100 transition hover:scale-105"
              >
                {(data.profile.full_name || 'S')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() || '')
                  .join('')}
              </button>
              <OriginAwareMenu
                align="right"
                className="lg:hidden"
                trigger={({ open, toggle }) => (
                  <button
                    type="button"
                    onClick={toggle}
                    aria-label="Toggle menu"
                    aria-expanded={open}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0F172A] shadow-2xs transition hover:border-blue-300"
                  >
                    {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                  </button>
                )}
                items={[
                  ...SIDEBAR_ITEMS.map((item) => ({
                    id: item.id,
                    label: item.label,
                    active: tab === item.id,
                    onSelect: () => setTab(item.id),
                  })),
                  {
                    id: 'logout',
                    label: 'LOGOUT',
                    danger: true,
                    icon: <LogOut className="h-3.5 w-3.5" />,
                    onSelect: () => setConfirmLogout(true),
                  },
                ]}
              />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-8 sm:py-6">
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
              {/* 1. Hero Welcome Card (Compact on Mobile, Rich on Desktop) */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#061848] via-[#0B3996] to-[#1A6CE8] p-4 text-white shadow-[0_12px_28px_-10px_rgba(13,59,153,0.45)] sm:rounded-[26px] sm:p-7">
                {/* Ambient Glow Flares */}
                <div className="pointer-events-none absolute -top-12 -right-10 h-36 w-36 rounded-full bg-cyan-400/25 blur-2xl sm:h-44 sm:w-44" />

                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-blue-100 sm:text-sm">Hello,</p>
                    <h2 className="mt-0.5 flex items-center gap-1.5 text-lg font-extrabold tracking-tight text-white sm:text-3xl">
                      <span className="truncate text-white">
                        {data.profile.full_name || firstName}
                      </span>
                      <Image
                        src="/icons/3d/waving_hand_3d.png"
                        alt=""
                        width={28}
                        height={28}
                        className="inline-block h-5 w-5 shrink-0 drop-shadow-md sm:h-8 sm:w-8"
                      />
                    </h2>
                    <p className="mt-1 text-[11px] text-blue-100 sm:text-sm">
                      <span className="hidden sm:inline">Keep Learning. Keep Improving. </span>
                      <span className="font-bold text-amber-300">Crack NORCET</span> with Confidence!
                    </p>
                    <MagneticButton
                      onClick={() => setTab('tests')}
                      className="mt-2.5 inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-white px-4 text-[11px] font-extrabold text-[#0A2568] shadow-md transition hover:bg-blue-50 sm:mt-4 sm:min-h-[42px] sm:px-6 sm:text-xs"
                    >
                      <span>Let&apos;s Start</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </MagneticButton>
                  </div>

                  {/* 3D Medical Illustration */}
                  <div className="relative flex h-16 w-16 shrink-0 items-center justify-center sm:h-32 sm:w-32">
                    <div className="absolute inset-0.5 rounded-2xl bg-white/10 backdrop-blur-xs ring-1 ring-white/20 sm:rounded-3xl" />
                    <Image
                      src="/icons/3d/books_3d.png"
                      alt=""
                      width={96}
                      height={96}
                      className="relative z-10 h-12 w-12 translate-y-1 object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)] sm:h-24 sm:w-24 sm:translate-y-2"
                    />
                    <Image
                      src="/icons/3d/stethoscope_3d.png"
                      alt=""
                      width={64}
                      height={64}
                      className="absolute -top-1 -right-1 z-20 h-8 w-8 -rotate-12 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.4)] sm:h-16 sm:w-16"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Compact Unified 3-in-1 Spotlight Banner: Continue Test + Latest Test + Offer */}
              {(() => {
                const allTestsSorted = [
                  ...data.purchasedTests.map((t) => ({
                    id: t.id,
                    slug: t.slug,
                    title: t.title,
                    question_count: t.question_count,
                    duration_min: t.duration_min,
                    price_paise: 0,
                    owned: true,
                    created_at: t.created_at || t.purchase_date,
                  })),
                  ...data.availableTests
                    .filter((t) => t.category !== 'NORCET PYQ')
                    .map((t) => ({
                      id: t.id,
                      slug: t.slug,
                      title: t.title,
                      question_count: t.question_count,
                      duration_min: t.duration_min,
                      price_paise: t.price_paise,
                      owned: false,
                      created_at: t.created_at || '',
                    })),
                ].sort(
                  (a, b) =>
                    new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
                );

                const latestTest = allTestsSorted[0] ?? null;
                const continueTest = data.activeAttempt
                  ? {
                      slug: data.activeAttempt.test_slug,
                      title: data.activeAttempt.test_title,
                      isOngoing: true,
                    }
                  : data.purchasedTests[0]
                    ? {
                        slug: data.purchasedTests[0].slug,
                        title: data.purchasedTests[0].title,
                        isOngoing: false,
                      }
                    : null;
                const topOffer = (data.offers ?? [])[0] ?? null;

                return (
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#071B4E] via-[#0E3A96] to-[#1A6CE8] p-3 text-white shadow-[0_12px_28px_-10px_rgba(13,59,153,0.42)] sm:rounded-[26px] sm:p-5">
                    <div className="relative z-10 grid gap-2 sm:gap-3 lg:grid-cols-3">
                      {/* Slot 1: Continue Test */}
                      <div className="flex items-center justify-between gap-2.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 backdrop-blur-sm sm:flex-col sm:items-stretch sm:justify-between sm:rounded-2xl sm:p-4">
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-emerald-200 uppercase sm:text-[10px]">
                            <Play className="h-2.5 w-2.5 fill-current" />
                            <span>{continueTest?.isOngoing ? 'Resume' : 'Continue Test'}</span>
                          </span>
                          <h3 className="mt-1 truncate text-xs font-extrabold text-white sm:mt-2 sm:text-base">
                            {continueTest ? continueTest.title : 'Start First Mock Test'}
                          </h3>
                          <p className="mt-0.5 hidden text-[11px] text-blue-100 sm:block">
                            {continueTest?.isOngoing
                              ? 'Your timer & saved answers are waiting'
                              : continueTest
                                ? 'Unlocked & ready to attempt'
                                : 'Explore NORCET & GIMS papers'}
                          </p>
                        </div>
                        <div className="shrink-0 sm:mt-3">
                          {continueTest ? (
                            <Link
                              href={`/mock-tests/exam/${continueTest.slug}`}
                              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#0A2568] shadow-xs transition hover:bg-blue-50 sm:px-4 sm:text-xs"
                            >
                              <span>{continueTest.isOngoing ? 'Resume' : 'Attempt'}</span>
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setTab('tests')}
                              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#0A2568] shadow-xs transition hover:bg-blue-50 sm:px-4 sm:text-xs"
                            >
                              <span>Start</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Slot 2: New Latest Uploaded Test */}
                      <div className="flex items-center justify-between gap-2.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 backdrop-blur-sm sm:flex-col sm:items-stretch sm:justify-between sm:rounded-2xl sm:p-4">
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1 rounded-full bg-cyan-400/20 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-cyan-200 uppercase sm:text-[10px]">
                            <Sparkles className="h-2.5 w-2.5" />
                            <span>Latest Upload</span>
                          </span>
                          <h3 className="mt-1 truncate text-xs font-extrabold text-white sm:mt-2 sm:text-base">
                            {latestTest ? latestTest.title : 'New Tests Soon'}
                          </h3>
                          <p className="mt-0.5 hidden items-center gap-2 text-[11px] text-blue-100 sm:flex">
                            {latestTest ? (
                              <>
                                <span>{latestTest.question_count} Qs</span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {latestTest.duration_min} Mins
                                </span>
                                <span>·</span>
                                <span className="font-bold text-amber-300">
                                  {latestTest.owned
                                    ? 'Unlocked'
                                    : `₹${Math.round(latestTest.price_paise / 100)}`}
                                </span>
                              </>
                            ) : (
                              'Stay tuned for new papers'
                            )}
                          </p>
                        </div>
                        <div className="shrink-0 sm:mt-3">
                          {latestTest?.owned ? (
                            <Link
                              href={`/mock-tests/exam/${latestTest.slug}`}
                              className="inline-flex items-center gap-1 rounded-full bg-cyan-400 px-3 py-1.5 text-[11px] font-extrabold text-[#061848] shadow-xs transition hover:bg-cyan-300 sm:px-4 sm:text-xs"
                            >
                              <span>Open</span>
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setTab('tests')}
                              className="inline-flex items-center gap-1 rounded-full bg-cyan-400 px-3 py-1.5 text-[11px] font-extrabold text-[#061848] shadow-xs transition hover:bg-cyan-300 sm:px-4 sm:text-xs"
                            >
                              <span>
                                {latestTest
                                  ? `₹${Math.round(latestTest.price_paise / 100)}`
                                  : 'Unlock'}
                              </span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Slot 3: Active Offer */}
                      <div className="flex items-center justify-between gap-2.5 rounded-xl border border-amber-300/40 bg-gradient-to-br from-amber-400/20 to-orange-500/20 px-3 py-2.5 backdrop-blur-sm sm:flex-col sm:items-stretch sm:justify-between sm:rounded-2xl sm:p-4">
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-[#0A2568] uppercase sm:text-[10px]">
                            <Gift className="h-2.5 w-2.5" />
                            <span>Offer</span>
                          </span>
                          <h3 className="mt-1 truncate text-xs font-extrabold text-white sm:mt-2 sm:text-base">
                            {topOffer
                              ? `${topOffer.title} · ₹${Math.round(topOffer.price_paise / 100)}`
                              : 'NORCET PYQ Bundle'}
                          </h3>
                          <p className="mt-0.5 hidden text-[11px] text-amber-100 sm:block">
                            {topOffer
                              ? `All ${topOffer.tests.length} papers unlocked together`
                              : 'Save big on complete bundles'}
                          </p>
                        </div>
                        <div className="shrink-0 sm:mt-3">
                          <button
                            type="button"
                            onClick={() => setTab('tests')}
                            className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-3 py-1.5 text-[11px] font-extrabold text-[#0A2568] shadow-xs transition hover:bg-amber-200 sm:px-4 sm:text-xs"
                          >
                            <span>View</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 2. 6-Card Interactive 3D Action Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                {[
                  {
                    title: 'Mock Tests',
                    sub: 'Attempt & Analyze',
                    iconSrc: '/icons/3d/clipboard_3d.png',
                    haloCls: 'bg-blue-50 ring-1 ring-blue-100',
                    cardCls: 'border-blue-100/90 hover:border-blue-300 hover:shadow-blue-500/15',
                    glowCls: 'from-blue-500/10',
                    chevronCls: 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white',
                    onClick: () => setTab('tests'),
                  },
                  {
                    title: 'My Results',
                    sub: 'Track Your Progress',
                    iconSrc: '/icons/3d/chart_increasing_3d.png',
                    haloCls: 'bg-emerald-50 ring-1 ring-emerald-100',
                    cardCls: 'border-emerald-100/90 hover:border-emerald-300 hover:shadow-emerald-500/15',
                    glowCls: 'from-emerald-500/10',
                    chevronCls: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
                    onClick: () => {
                      document
                        .getElementById('recent-results')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    },
                  },
                  {
                    title: 'Study PDFs',
                    sub: 'Notes & Answer Keys',
                    iconSrc: '/icons/3d/books_3d.png',
                    haloCls: 'bg-sky-50 ring-1 ring-sky-100',
                    cardCls: 'border-sky-100/90 hover:border-sky-300 hover:shadow-sky-500/15',
                    glowCls: 'from-sky-500/10',
                    chevronCls: 'bg-sky-50 text-sky-600 group-hover:bg-sky-600 group-hover:text-white',
                    onClick: () => setTab('materials'),
                  },
                  {
                    title: 'Pay History',
                    sub: 'View Transactions',
                    iconSrc: '/icons/3d/credit_card_3d.png',
                    haloCls: 'bg-indigo-50 ring-1 ring-indigo-100',
                    cardCls: 'border-indigo-100/90 hover:border-indigo-300 hover:shadow-indigo-500/15',
                    glowCls: 'from-indigo-500/10',
                    chevronCls: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white',
                    onClick: () => setTab('payments'),
                  },
                  {
                    title: 'Offers',
                    sub: 'Unlock Amazing Deals',
                    iconSrc: '/icons/3d/wrapped_gift_3d.png',
                    haloCls: 'bg-amber-50 ring-1 ring-amber-100',
                    cardCls: 'border-amber-100/90 hover:border-amber-300 hover:shadow-amber-500/15',
                    glowCls: 'from-amber-500/10',
                    chevronCls: 'bg-amber-50 text-amber-700 group-hover:bg-amber-500 group-hover:text-white',
                    onClick: () => setTab('tests'),
                  },
                ].map((card) => (
                  <VelocityTiltCard key={card.title} className="h-full">
                    <button
                      type="button"
                      onClick={card.onClick}
                      className={`group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[22px] border bg-white p-3.5 text-left shadow-[0_10px_24px_-8px_rgba(15,43,107,0.10)] transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-[0.97] sm:p-4 ${card.cardCls}`}
                    >
                      <div
                        className={`pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-gradient-to-br ${card.glowCls} to-transparent opacity-80`}
                      />
                      <div
                        className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-110 ${card.haloCls}`}
                      >
                        <Image
                          src={card.iconSrc}
                          alt=""
                          width={36}
                          height={36}
                          className="h-9 w-9 object-contain drop-shadow-[0_4px_8px_rgba(15,43,107,0.18)]"
                        />
                      </div>
                      <div className="relative z-10 mt-3 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-extrabold text-[#0F172A] sm:text-sm">
                            {card.title}
                          </p>
                          <p className="truncate text-[11px] font-medium text-slate-500">
                            {card.sub}
                          </p>
                        </div>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors ${card.chevronCls}`}
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  </VelocityTiltCard>
                ))}

                <VelocityTiltCard className="h-full">
                  <a
                    href="https://wa.me/919587867559?text=Hi%20Med%20Mindset%20Support%2C%20I%20need%20help%20with%20my%20mock%20test."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[22px] border border-teal-100/90 bg-white p-3.5 text-left shadow-[0_10px_24px_-8px_rgba(15,43,107,0.10)] transition-all duration-200 hover:-translate-y-1 hover:border-teal-300 hover:shadow-lg hover:shadow-teal-500/15 active:scale-[0.97] sm:p-4"
                  >
                    <div className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-gradient-to-br from-teal-500/10 to-transparent opacity-80" />
                    <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 ring-1 ring-teal-100 transition-transform duration-200 group-hover:scale-110">
                      <Image
                        src="/icons/3d/headphone_3d.png"
                        alt=""
                        width={36}
                        height={36}
                        className="h-9 w-9 object-contain drop-shadow-[0_4px_8px_rgba(15,43,107,0.18)]"
                      />
                    </div>
                    <div className="relative z-10 mt-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-extrabold text-[#0F172A] sm:text-sm">
                          Support
                        </p>
                        <p className="truncate text-[11px] font-medium text-slate-500">
                          Get Help Anytime
                        </p>
                      </div>
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-600 transition-colors group-hover:bg-teal-600 group-hover:text-white">
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </a>
                </VelocityTiltCard>
              </div>

              {/* 3. Unified 4-Metric Horizontal Stats Strip */}
              <div className="grid grid-cols-2 gap-4 rounded-[22px] border border-blue-100/80 bg-white p-4 shadow-[0_10px_26px_-8px_rgba(15,43,107,0.10)] sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-slate-100">
                <div className="flex flex-col items-center justify-center text-center">
                  <div className="relative flex h-14 w-14 items-center justify-center">
                    <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                      <circle cx="28" cy="28" r="23" fill="none" stroke="#E2E8F0" strokeWidth="5" />
                      <circle
                        cx="28"
                        cy="28"
                        r="23"
                        fill="none"
                        stroke="#1A73E8"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray="144.5"
                        strokeDashoffset={
                          144.5 -
                          (144.5 * Math.min(100, Math.max(0, data.performance.overallAccuracy))) /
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

                <div className="flex flex-col items-center justify-center text-center sm:px-3">
                  <Image
                    src="/icons/3d/memo_3d.png"
                    alt=""
                    width={32}
                    height={32}
                    className="h-8 w-8 object-contain drop-shadow-xs"
                  />
                  <p className="mt-1.5 text-base font-extrabold text-[#0F172A]">
                    {data.stats.attemptedTestsCount}/
                    {data.stats.availableTestsCount + data.stats.purchasedTestsCount}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">Tests Attempted</p>
                </div>

                <div className="flex flex-col items-center justify-center text-center sm:px-3">
                  <Image
                    src="/icons/3d/glowing_star_3d.png"
                    alt=""
                    width={32}
                    height={32}
                    className="h-8 w-8 object-contain drop-shadow-xs"
                  />
                  <p className="mt-1.5 text-base font-extrabold text-[#0F172A]">
                    {data.performance.highestMarks}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">Highest Score</p>
                </div>

                <div className="flex flex-col items-center justify-center text-center sm:px-3">
                  <Image
                    src="/icons/3d/trophy_3d.png"
                    alt=""
                    width={32}
                    height={32}
                    className="h-8 w-8 object-contain drop-shadow-xs"
                  />
                  <p className="mt-1.5 text-base font-extrabold text-[#0A2568]">
                    {data.stats.bestRank ? `Rank #${data.stats.bestRank}` : '—'}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">Best Rank</p>
                </div>
              </div>

              {/* Ready to Attempt (Top Unlocked Tests) */}
              {data.purchasedTests.length > 0 ? (
                <div className="rounded-[22px] border border-blue-100/80 bg-white p-5 shadow-[0_10px_24px_-8px_rgba(15,43,107,0.08)] sm:p-6">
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
                      className="text-xs font-bold text-[#1A73E8] hover:underline"
                    >
                      View All Tests →
                    </button>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {data.purchasedTests.slice(0, 4).map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-blue-100/80 bg-[#F5F8FE] p-3.5 transition hover:border-blue-300"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#0F172A]">{t.title}</p>
                          <p className="text-[11px] font-medium text-slate-500">
                            {t.question_count} Qs · {t.duration_min} Mins · {t.purchase_type}
                          </p>
                        </div>
                        <Link
                          href={`/mock-tests/exam/${t.slug}`}
                          className="shrink-0 rounded-full bg-gradient-to-r from-[#0A2568] to-[#1A73E8] px-4 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95"
                        >
                          Start →
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* B. Test Performance and Ranking (Lazy-loaded ONLY when user clicks Show Test History) */}
              <div
                id="recent-results"
                className="rounded-[22px] border border-blue-100/80 bg-white p-5 shadow-[0_10px_24px_-8px_rgba(15,43,107,0.08)] sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-[#0F172A]">
                      Test History &amp; Rankings
                    </h2>
                    <p className="text-xs text-slate-500">
                      {historyLoaded
                        ? 'Your recent attempts, marks, and all-India ranks.'
                        : 'Load your past test attempts, marks, and rankings on demand.'}
                    </p>
                  </div>
                  {!historyLoaded ? (
                    <ProgressButton
                      state={loadingHistory ? 'loading' : 'idle'}
                      idleLabel="Show Test History"
                      loadingLabel="Loading History..."
                      onClick={() => void loadHistory()}
                    />
                  ) : null}
                </div>

                <SkeletonHandoff
                  loading={loadingHistory}
                  skeleton={
                    <div className="mt-4 space-y-2.5">
                      <SkeletonBlock className="h-12 w-full rounded-xl" />
                      <SkeletonBlock className="h-12 w-full rounded-xl" />
                      <SkeletonBlock className="h-12 w-full rounded-xl" />
                    </div>
                  }
                >
                  {!historyLoaded ? null : data.recentTestPerformance.length === 0 ? (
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
                </SkeletonHandoff>
              </div>

              {/* C. Performance Overview (shown after history is loaded) */}
              {historyLoaded ? (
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
              ) : null}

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
              {/* Header + Search + Category Filter */}
              <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#061848] via-[#0B3996] to-[#1A6CE8] p-5 text-white shadow-[0_14px_30px_-10px_rgba(13,59,153,0.4)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs ring-1 ring-white/20">
                      <Image
                        src="/icons/3d/books_3d.png"
                        alt=""
                        width={36}
                        height={36}
                        className="h-9 w-9 object-contain drop-shadow-md"
                      />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                        Study Material &amp; PDFs
                      </h2>
                      <p className="text-xs text-blue-100">
                        {filteredPdfs.length} curated notes, high-yield sheets &amp; answer keys
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <ExpandableSearch
                    value={pdfQuery}
                    onChange={setPdfQuery}
                    placeholder="Search study PDFs by title..."
                    tone="dark"
                    defaultExpanded
                    className="flex-1"
                  />
                  <select
                    value={pdfCategory}
                    onChange={(e) => setPdfCategory(e.target.value)}
                    className="h-10 rounded-full border border-white/25 bg-white px-4 text-xs font-bold text-[#0A2568] shadow-xs focus:outline-none"
                  >
                    <option value="all">All Categories</option>
                    {PDF_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredPdfs.length === 0 ? (
                <div className="rounded-[22px] border border-blue-100/80 bg-white p-10 text-center text-sm font-medium text-slate-500 shadow-sm">
                  No study PDFs match your search.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredPdfs.map((pdf) => (
                    <div
                      key={pdf.id}
                      className="group flex flex-col justify-between rounded-[22px] border border-blue-100/80 bg-white p-5 shadow-[0_10px_24px_-8px_rgba(15,43,107,0.08)] transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#0A2568]">
                            <FileText className="h-3 w-3 text-[#1A73E8]" />
                            {pdf.category}
                          </span>
                          <span className="text-[11px] font-medium text-slate-400">
                            {formatDate(pdf.created_at)}
                          </span>
                        </div>
                        <h3 className="mt-3 text-base font-extrabold text-[#0F172A] group-hover:text-[#0A2568]">
                          {pdf.title}
                        </h3>
                        {pdf.description ? (
                          <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">
                            {pdf.description}
                          </p>
                        ) : null}
                      </div>
                      <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3.5">
                        <a
                          href={pdf.drive_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#0A2568] to-[#1A73E8] px-3 py-2 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>View PDF</span>
                        </a>
                        <a
                          href={getDriveDownloadUrl(pdf.drive_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/50 px-3 py-2 text-xs font-bold text-[#0A2568] transition hover:bg-blue-100"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download</span>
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
            <div className="space-y-5">
              <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#061848] via-[#0B3996] to-[#1A6CE8] p-5 text-white shadow-[0_14px_30px_-10px_rgba(13,59,153,0.4)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs ring-1 ring-white/20">
                      <Image
                        src="/icons/3d/credit_card_3d.png"
                        alt=""
                        width={36}
                        height={36}
                        className="h-9 w-9 object-contain drop-shadow-md"
                      />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                        Payment History
                      </h2>
                      <p className="text-xs text-blue-100">
                        {data.paymentHistory.length} total transactions · Cashfree verified receipts
                      </p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-right backdrop-blur-xs">
                    <p className="text-[10px] font-bold tracking-wider text-blue-100 uppercase">
                      Successful Orders
                    </p>
                    <p className="text-lg font-extrabold text-white">
                      {data.paymentHistory.filter((tx) => tx.status === 'Successful').length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-[22px] border border-blue-100/80 bg-white p-4 shadow-[0_10px_24px_-8px_rgba(15,43,107,0.08)] sm:p-6">
                <SkeletonHandoff
                  loading={!paymentsLoaded}
                  skeleton={
                    <div className="space-y-3 py-2">
                      <SkeletonBlock className="h-14 w-full rounded-xl" />
                      <SkeletonBlock className="h-14 w-full rounded-xl" />
                      <SkeletonBlock className="h-14 w-full rounded-xl" />
                    </div>
                  }
                >
                {data.paymentHistory.length === 0 ? (
                  <p className="py-6 text-center text-sm font-medium text-slate-500">
                    No transactions found yet.
                  </p>
                ) : (
                  <>
                    {/* Mobile Card List */}
                    <div className="space-y-3 sm:hidden">
                      {data.paymentHistory.map((tx) => (
                        <div
                          key={tx.id}
                          className="rounded-2xl border border-slate-200/80 bg-[#F8FAFE] p-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-extrabold text-[#0F172A]">
                                {tx.product_name}
                              </p>
                              <p className="text-[11px] font-medium text-slate-500">
                                {formatDate(tx.created_at)} · {tx.purchase_type}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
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
                          </div>
                          <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5">
                            <span className="text-sm font-extrabold text-[#0A2568]">
                              ₹{(tx.amount_paise / 100).toFixed(2)}
                            </span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedTx(tx)}
                                className="rounded-full border border-blue-200 bg-white px-3 py-1 text-[11px] font-bold text-[#0A2568]"
                              >
                                Details
                              </button>
                              <button
                                type="button"
                                onClick={() => downloadReceipt(tx)}
                                className="rounded-full bg-[#0A2568] px-3 py-1 text-[11px] font-bold text-white"
                              >
                                Receipt
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden overflow-x-auto sm:block">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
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
                            <tr key={tx.id} className="hover:bg-blue-50/40">
                              <td className="px-2 py-3 text-slate-500">
                                {formatDate(tx.created_at)}
                              </td>
                              <td className="px-2 py-3 font-bold text-[#0F172A]">
                                {tx.product_name}
                                <span className="block text-[11px] font-normal text-slate-500">
                                  {tx.purchase_type} · {tx.payment_gateway}
                                </span>
                              </td>
                              <td className="px-2 py-3 font-mono text-xs text-slate-600">
                                {tx.order_id}
                              </td>
                              <td className="px-2 py-3 font-extrabold text-[#0A2568]">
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
                              <td className="px-2 py-3 text-right">
                                <div className="inline-flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedTx(tx)}
                                    className="rounded-full border border-blue-200 bg-blue-50/60 px-3 py-1 text-xs font-bold text-[#0A2568] hover:bg-blue-100"
                                  >
                                    Details
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => downloadReceipt(tx)}
                                    className="rounded-full bg-[#0A2568] px-3 py-1 text-xs font-bold text-white hover:bg-[#0E44A8]"
                                  >
                                    Receipt
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
                </SkeletonHandoff>
              </div>
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* 5. PROFILE                                                     */}
          {/* ============================================================== */}
          {tab === 'profile' ? (
            <form onSubmit={handleSaveProfile} className="max-w-3xl space-y-5">
              {/* Royal Blue Profile Header */}
              <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#061848] via-[#0B3996] to-[#1A6CE8] p-5 text-white shadow-[0_14px_30px_-10px_rgba(13,59,153,0.4)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {data.profile.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={data.profile.avatar_url}
                        alt={data.profile.full_name}
                        className="h-16 w-16 rounded-full border-2 border-white/60 object-cover shadow-md"
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/50 bg-white/15 text-xl font-extrabold text-white shadow-md">
                        {firstName[0]}
                      </div>
                    )}
                    <div>
                      <h2 className="text-lg font-extrabold text-white sm:text-xl">
                        {data.profile.full_name}
                      </h2>
                      <p className="text-xs text-blue-100">{data.profile.email}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                          {data.profile.student_code}
                        </span>
                        <span className="text-[11px] text-blue-100">
                          Joined {formatDate(data.profile.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Image
                    src="/icons/3d/identification_card_3d.png"
                    alt=""
                    width={56}
                    height={56}
                    className="hidden h-14 w-14 object-contain drop-shadow-md sm:block"
                  />
                </div>
              </div>

              {/* Editable Profile Card */}
              <div className="space-y-5 rounded-[22px] border border-blue-100/80 bg-white p-5 shadow-[0_10px_24px_-8px_rgba(15,43,107,0.08)] sm:p-6">
                {profileMsg ? (
                  <div
                    className={`rounded-xl px-4 py-2.5 text-xs font-semibold ${
                      profileMsg.ok
                        ? 'bg-emerald-50 text-emerald-900'
                        : 'bg-rose-50 text-rose-900'
                    }`}
                  >
                    {profileMsg.text}
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#0F172A]">
                      Google Email (Read-Only)
                    </label>
                    <input
                      type="email"
                      readOnly
                      value={data.profile.email}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F172A]">
                      Leaderboard Nickname
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1A73E8] focus:ring-2 focus:ring-blue-100 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F172A]">
                      Mobile Number (10 Digits)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1A73E8] focus:ring-2 focus:ring-blue-100 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F172A]">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1A73E8] focus:ring-2 focus:ring-blue-100 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F172A]">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#1A73E8] focus:ring-2 focus:ring-blue-100 focus:outline-none"
                    >
                      <option value="">Select</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F172A]">State</label>
                    <input
                      type="text"
                      maxLength={60}
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="e.g., Uttar Pradesh"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1A73E8] focus:ring-2 focus:ring-blue-100 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#0F172A]">City</label>
                    <input
                      type="text"
                      maxLength={60}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g., Lucknow"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1A73E8] focus:ring-2 focus:ring-blue-100 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <AnimatedToggle
                    id="exam-focus-toggle"
                    checked={examFocusMode}
                    onChange={(next) => {
                      setExamFocusMode(next);
                      try {
                        localStorage.setItem('mm_focus_mode', next ? '1' : '0');
                      } catch {}
                    }}
                    label="Exam Focus & Timer Alerts"
                    description="Keep distraction-free fullscreen reminders active during live CBT tests."
                  />
                </div>

                <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4">
                  <ProgressButton
                    type="submit"
                    state={
                      savingProfile
                        ? 'loading'
                        : profileMsg?.ok
                          ? 'success'
                          : profileMsg && !profileMsg.ok
                            ? 'error'
                            : 'idle'
                    }
                    idleLabel="Save Profile"
                    loadingLabel="Saving..."
                    successLabel="Saved!"
                    errorLabel="Save Failed"
                    className="min-h-[44px] px-7 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setConfirmLogout(true)}
                    className="min-h-[44px] rounded-full border border-rose-300 bg-rose-50 px-6 text-sm font-bold text-rose-700 transition hover:bg-rose-100"
                  >
                    Logout
                  </button>
                </div>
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
              <HoldToConfirm
                label="Hold to Logout"
                holdingLabel="Keep Holding..."
                confirmedLabel="Signing Out..."
                durationMs={950}
                onConfirm={() => handleLogout()}
                className="bg-rose-600 text-white hover:bg-rose-700"
              />
            </div>
          </div>
        </div>
      ) : null}
      {/* Mobile Translucent Bottom App Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 px-2 pt-1 pb-2 shadow-[0_-6px_24px_rgba(15,43,107,0.08)] backdrop-blur-lg lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {[
            { id: 'home' as const, label: 'Home', Icon: Home },
            { id: 'tests' as const, label: 'Mock Tests', Icon: ClipboardList },
            { id: 'materials' as const, label: 'PDFs', Icon: BookOpen },
            { id: 'payments' as const, label: 'Payments', Icon: CreditCard },
            { id: 'profile' as const, label: 'Profile', Icon: User },
          ].map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`relative flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold transition ${
                  active ? 'text-[#007AFF]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {active ? (
                  <span className="absolute -top-1 h-0.5 w-7 rounded-full bg-[#007AFF]" />
                ) : null}
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                <span className="mt-1 truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
