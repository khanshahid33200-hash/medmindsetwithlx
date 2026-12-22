'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminPaidStudentsCard } from '@/components/admin/AdminPaidStudentsCard';
import { MtOffersManager } from '@/components/admin/mt/MtOffersManager';

interface MtTestSummary {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  subject: string | null;
  duration_min: number;
  marks_correct: number;
  marks_negative: number;
  price_paise: number;
  status: 'draft' | 'published' | 'closed';
  starts_at: string | null;
  ends_at: string | null;
  answers_release: 'after_submit' | 'after_window';
  question_count: number;
  attempt_count: number;
  unique_attempted?: number;
  unique_submitted?: number;
  submitted_count?: number;
  in_progress_count?: number;
  best_score?: number | null;
  avg_score?: number | null;
  completion_rate?: number;
  unique_bought?: number;
  revenue_paise?: number;
  refund_paise?: number;
}

interface MtAnalyticsSummary {
  total_tests: number;
  published_tests: number;
  total_questions: number;
  total_attempts: number;
  total_unique_students_bought?: number;
  total_unique_students_attempted: number;
  total_unique_students_submitted: number;
  overall_best_score: number | null;
  total_revenue_paise?: number;
  total_refund_paise?: number;
}

interface MtTestDetail extends MtTestSummary {
  description: string | null;
  instructions: string | null;
  practice_after_close: boolean;
  light_deterrents: boolean;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  key_version: number;
  payment_url: string | null;
}

interface MtAdminQuestion {
  id: string;
  position: number;
  subject: string | null;
  body: string;
  image_url: string | null;
  options: Array<{ id: 'a' | 'b' | 'c' | 'd'; text: string }>;
  status: 'active' | 'bonus' | 'dropped';
  correct_option: 'a' | 'b' | 'c' | 'd';
  explanation: string;
}

interface MtTestAnalyticsDetail {
  active_students_now: number;
  unique_attempted: number;
  unique_submitted: number;
  total_attempts: number;
  submitted_attempts: number;
  in_progress_attempts: number;
  completion_rate: number;
  best_score: number | null;
  lowest_score: number | null;
  avg_score: number | null;
  avg_accuracy: number | null;
  unique_bought?: number;
  revenue_paise?: number;
  refund_paise?: number;
}

interface MtStudentFirstAttemptRow {
  student_id: string;
  full_name: string;
  email: string;
  first_attempt_status: string;
  first_attempt_marks: number | null;
  correct: number | null;
  wrong: number | null;
  accuracy: number | null;
  started_at: string;
  submitted_at: string | null;
}

interface MtStudentActivityDetail {
  student: {
    student_id: string;
    student_code: string;
    full_name: string;
    email: string;
    phone: string | null;
  };
  access: {
    order_id: string | null;
    granted_at: string;
    revoked_at: string | null;
  } | null;
  orders: Array<{
    id: string;
    amount_paise: number;
    status: string;
    payment_gateway: string;
    created_at: string;
  }>;
  attempts: Array<{
    id: string;
    attempt_no: number;
    status: string;
    ranked: boolean;
    score: number | null;
    correct: number | null;
    wrong: number | null;
    unattempted: number | null;
    accuracy: number | null;
    tab_hidden_count: number | null;
    started_at: string;
    expires_at: string;
    submitted_at: string | null;
  }>;
}

interface CsvDryRunState {
  totalRows: number;
  validCount: number;
  errors: Array<{ rowNumber: number; column: string; reason: string }>;
  warnings: string[];
}

const CSV_TEMPLATE = [
  'question_text,option_a,option_b,option_c,option_d,correct_option,explanation,subject,image_url',
  '"Normal adult resting heart rate?","40-60","60-100","100-120","120-140",b,"Normal adult resting heart rate is 60-100 bpm.",Physiology,',
].join('\n');

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

interface BundleAnalyticsRow {
  id: string;
  slug: string;
  title: string;
  status: string;
  price_paise: number;
  test_count: number;
  test_ids: string[];
  question_count: number;
  unique_bought: number;
  revenue_paise: number;
  refund_paise: number;
  unique_attempted: number;
  unique_submitted: number;
  attempt_count: number;
  in_progress_count: number;
  completion_rate: number;
  best_score: number | null;
}

export function MtAdminManager() {
  const [tests, setTests] = useState<MtTestSummary[]>([]);
  const [bundleAnalytics, setBundleAnalytics] = useState<BundleAnalyticsRow[]>([]);
  const [showIndividualPyq, setShowIndividualPyq] = useState(false);
  const [analyticsSummary, setAnalyticsSummary] = useState<MtAnalyticsSummary | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [refreshingList, setRefreshingList] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Create draft form
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newDuration, setNewDuration] = useState(120);
  const [newPriceRupees, setNewPriceRupees] = useState(10);
  const [creating, setCreating] = useState(false);

  // Selected test editor
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<MtTestDetail | null>(null);
  const [testAnalytics, setTestAnalytics] = useState<MtTestAnalyticsDetail | null>(null);
  const [questions, setQuestions] = useState<MtAdminQuestion[]>([]);
  const [attemptCount, setAttemptCount] = useState(0);
  const [tab, setTab] = useState<'analytics' | 'settings' | 'questions' | 'csv'>('analytics');
  const [studentList, setStudentList] = useState<MtStudentFirstAttemptRow[] | null>(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [selectedStudentActivity, setSelectedStudentActivity] =
    useState<MtStudentActivityDetail | null>(null);
  const [loadingStudentActivity, setLoadingStudentActivity] = useState(false);

  // Question form
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [qBody, setQBody] = useState('');
  const [qSubject, setQSubject] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrect, setQCorrect] = useState<'a' | 'b' | 'c' | 'd'>('a');
  const [qExplanation, setQExplanation] = useState('');
  const [qStatus, setQStatus] = useState<'active' | 'bonus' | 'dropped'>('active');
  const [savingQ, setSavingQ] = useState(false);

  // CSV import
  const [csvText, setCsvText] = useState('');
  const [dryRun, setDryRun] = useState<CsvDryRunState | null>(null);
  const [importing, setImporting] = useState(false);

  // Manual student access grant/revoke
  const [accessEmail, setAccessEmail] = useState('');
  const [grantingAccess, setGrantingAccess] = useState(false);

  const loadTests = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/mt/tests');
      const json = (await res.json()) as {
        tests?: MtTestSummary[];
        bundle_analytics?: BundleAnalyticsRow[];
        summary?: MtAnalyticsSummary;
        error?: { message: string };
      };
      if (res.ok && json.tests) {
        setTests(json.tests);
        setBundleAnalytics(json.bundle_analytics ?? []);
        if (json.summary) setAnalyticsSummary(json.summary);
      } else if (json.error) {
        setFeedback({ ok: false, text: json.error.message });
      }
    } finally {
      setLoadingList(false);
      setRefreshingList(false);
    }
  }, []);

  const loadDetail = useCallback(async (testId: string) => {
    setStudentList(null);
    setSelectedStudentActivity(null);
    const res = await fetch(`/api/admin/mt/tests/${testId}`);
    const json = (await res.json()) as {
      test?: MtTestDetail;
      questions?: MtAdminQuestion[];
      attemptCount?: number;
      analytics?: MtTestAnalyticsDetail;
      error?: { message: string };
    };
    if (res.ok && json.test) {
      setDetail(json.test);
      setQuestions(json.questions ?? []);
      setAttemptCount(json.attemptCount ?? 0);
      setTestAnalytics(json.analytics ?? null);
    } else if (json.error) {
      setFeedback({ ok: false, text: json.error.message });
    }
  }, []);

  async function handleShowStudents(testId: string) {
    setLoadingStudents(true);
    setSelectedStudentActivity(null);
    try {
      const res = await fetch(`/api/admin/mt/tests/${testId}/students`);
      const json = (await res.json()) as {
        students?: MtStudentFirstAttemptRow[];
        error?: { message: string };
      };
      if (res.ok && json.students) {
        setStudentList(json.students);
      } else if (json.error) {
        setFeedback({ ok: false, text: json.error.message });
      }
    } finally {
      setLoadingStudents(false);
    }
  }

  async function handleLoadStudentActivity(testId: string, studentId: string) {
    setLoadingStudentActivity(true);
    try {
      const res = await fetch(
        `/api/admin/mt/tests/${testId}/students?studentId=${encodeURIComponent(studentId)}`
      );
      const json = (await res.json()) as MtStudentActivityDetail & {
        error?: { message: string };
      };
      if (res.ok && json.student) {
        setSelectedStudentActivity(json);
      } else if (json.error) {
        setFeedback({ ok: false, text: json.error.message });
      }
    } finally {
      setLoadingStudentActivity(false);
    }
  }

  useEffect(() => {
    void loadTests();
  }, [loadTests]);

  async function handleCreateTest(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/mt/tests', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          slug: newSlug || slugify(newTitle),
          duration_min: Number(newDuration),
          price_paise: Math.max(0, Math.round(Number(newPriceRupees) * 100)),
        }),
      });
      const json = (await res.json()) as {
        test?: { id: string; title: string };
        error?: { message: string };
      };
      if (!res.ok || !json.test) {
        setFeedback({ ok: false, text: json.error?.message || 'Could not create test.' });
        return;
      }
      setNewTitle('');
      setNewSlug('');
      setFeedback({ ok: true, text: `Draft test "${json.test.title}" created.` });
      await loadTests();
      setSelectedId(json.test.id);
      await loadDetail(json.test.id);
    } finally {
      setCreating(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!detail) return;
    setFeedback(null);
    const res = await fetch(`/api/admin/mt/tests/${detail.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title: detail.title,
        slug: detail.slug,
        category: detail.category || '',
        subject: detail.subject || '',
        description: detail.description || '',
        instructions: detail.instructions || '',
        duration_min: Number(detail.duration_min),
        marks_correct: Number(detail.marks_correct),
        marks_negative: Number(detail.marks_negative),
        price_paise: Number(detail.price_paise),
        payment_url: detail.payment_url || null,
        answers_release: detail.answers_release,
        practice_after_close: detail.practice_after_close,
        light_deterrents: detail.light_deterrents,
        shuffle_questions: detail.shuffle_questions,
        shuffle_options: detail.shuffle_options,
      }),
    });
    const json = (await res.json()) as { error?: { message: string } };
    if (!res.ok) {
      setFeedback({ ok: false, text: json.error?.message || 'Failed to save settings.' });
      return;
    }
    setFeedback({ ok: true, text: 'Test settings saved.' });
    await loadTests();
  }

  async function handlePublishOrClose(action: 'publish' | 'close') {
    if (!detail) return;
    setFeedback(null);
    const res = await fetch(`/api/admin/mt/tests/${detail.id}/${action}`, { method: 'POST' });
    const json = (await res.json()) as {
      test?: { status: 'draft' | 'published' | 'closed' };
      error?: { message: string };
    };
    if (!res.ok) {
      setFeedback({ ok: false, text: json.error?.message || `Failed to ${action} test.` });
      return;
    }
    setFeedback({
      ok: true,
      text: action === 'publish' ? 'Mock test published!' : 'Mock test closed.',
    });
    await Promise.all([loadTests(), loadDetail(detail.id)]);
  }

  function resetQuestionForm() {
    setEditingQId(null);
    setQBody('');
    setQSubject('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQCorrect('a');
    setQExplanation('');
    setQStatus('active');
  }

  function startEditQuestion(q: MtAdminQuestion) {
    setEditingQId(q.id);
    setQBody(q.body);
    setQSubject(q.subject || '');
    setQOptA(q.options.find((o) => o.id === 'a')?.text || '');
    setQOptB(q.options.find((o) => o.id === 'b')?.text || '');
    setQOptC(q.options.find((o) => o.id === 'c')?.text || '');
    setQOptD(q.options.find((o) => o.id === 'd')?.text || '');
    setQCorrect(q.correct_option);
    setQExplanation(q.explanation || '');
    setQStatus(q.status);
  }

  async function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!detail) return;
    setSavingQ(true);
    setFeedback(null);
    try {
      const options = [
        { id: 'a' as const, text: qOptA },
        { id: 'b' as const, text: qOptB },
        { id: 'c' as const, text: qOptC },
        { id: 'd' as const, text: qOptD },
      ];

      const res = await fetch('/api/admin/mt/questions', {
        method: editingQId ? 'PATCH' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(
          editingQId
            ? {
                id: editingQId,
                ...(attemptCount === 0
                  ? { subject: qSubject, body: qBody, options }
                  : {}),
                correct_option: qCorrect,
                explanation: qExplanation,
                status: qStatus,
              }
            : {
                test_id: detail.id,
                subject: qSubject,
                body: qBody,
                options,
                correct_option: qCorrect,
                explanation: qExplanation,
                status: qStatus,
              }
        ),
      });

      const json = (await res.json()) as { error?: { message: string } };
      if (!res.ok) {
        setFeedback({ ok: false, text: json.error?.message || 'Failed to save question.' });
        return;
      }
      resetQuestionForm();
      setFeedback({ ok: true, text: editingQId ? 'Question updated.' : 'Question added.' });
      await Promise.all([loadTests(), loadDetail(detail.id)]);
    } finally {
      setSavingQ(false);
    }
  }

  async function handleDeleteQuestion(id: string) {
    if (!detail) return;
    const res = await fetch('/api/admin/mt/questions', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    const json = (await res.json()) as { error?: { message: string } };
    if (!res.ok) {
      setFeedback({ ok: false, text: json.error?.message || 'Could not delete question.' });
      return;
    }
    setFeedback({ ok: true, text: 'Question deleted.' });
    await Promise.all([loadTests(), loadDetail(detail.id)]);
  }

  async function handleCsvAction(mode: 'dry_run' | 'commit') {
    if (!detail || !csvText.trim()) return;
    setImporting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/mt/import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ test_id: detail.id, mode, csv: csvText }),
      });
      const json = (await res.json()) as CsvDryRunState & {
        inserted?: number;
        error?: { message: string };
      };
      if (!res.ok) {
        setFeedback({ ok: false, text: json.error?.message || 'CSV import failed.' });
        return;
      }
      if (mode === 'dry_run') {
        setDryRun({
          totalRows: json.totalRows,
          validCount: json.validCount,
          errors: json.errors ?? [],
          warnings: json.warnings ?? [],
        });
      } else {
        setDryRun(null);
        setCsvText('');
        setFeedback({
          ok: true,
          text: `Imported ${json.inserted ?? 0} questions into "${detail.title}".`,
        });
        await Promise.all([loadTests(), loadDetail(detail.id)]);
      }
    } finally {
      setImporting(false);
    }
  }

  async function handleAccessAction(action: 'grant' | 'revoke') {
    if (!detail || !accessEmail.trim()) return;
    setGrantingAccess(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/mt/access', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action,
          test_id: detail.id,
          email: accessEmail.trim(),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string; error?: { message: string } };
      if (!res.ok) {
        setFeedback({ ok: false, text: json.error?.message || 'Action failed.' });
      } else {
        setFeedback({ ok: true, text: json.message || 'Updated student access.' });
        setAccessEmail('');
      }
    } finally {
      setGrantingAccess(false);
    }
  }

  function downloadTemplate() {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mock-test-questions-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F3A]">Mock Test Management</h1>
        <p className="mt-1 text-sm text-[#486581]">
          Create paid (₹10) or free (₹0) mock tests, add questions manually or via CSV, and publish.
        </p>
      </div>

      {feedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Create Draft Test */}
      <form
        onSubmit={handleCreateTest}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
      >
        <h2 className="text-base font-bold text-[#0B1F3A]">Create New Draft Mock Test</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-[#243B53]">Title *</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (!newSlug) setNewSlug(slugify(e.target.value));
              }}
              placeholder="e.g., AIIMS NORCET Mock Test 2"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0D7A5F] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Slug *</label>
            <input
              type="text"
              required
              value={newSlug}
              onChange={(e) => setNewSlug(slugify(e.target.value))}
              placeholder="norcet-mock-2"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0D7A5F] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Duration (Min)</label>
            <input
              type="number"
              min={1}
              max={300}
              value={newDuration}
              onChange={(e) => setNewDuration(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0D7A5F] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Price (₹, 0 = Free)</label>
            <div className="mt-1 flex gap-2">
              <input
                type="number"
                min={0}
                value={newPriceRupees}
                onChange={(e) => setNewPriceRupees(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0D7A5F] focus:outline-none"
              />
              <button
                type="submit"
                disabled={creating}
                className="shrink-0 rounded-xl bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
              >
                {creating ? '...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Analytics Summary (Zero Extra DB Queries) */}
      {analyticsSummary ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-[#627D98] uppercase">Total Tests</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">
              {analyticsSummary.total_tests}
            </p>
            <p className="text-[11px] text-[#0D7A5F]">
              {analyticsSummary.published_tests} published
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-[#627D98] uppercase">Total Questions</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">
              {analyticsSummary.total_questions}
            </p>
          </div>
          <div className="rounded-xl border border-[#BFE3D8] bg-[#EDF7F4] p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-[#095C47] uppercase">
              Successfully Bought
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">
              {analyticsSummary.total_unique_students_bought ?? 0}
            </p>
            <p className="text-[11px] text-[#095C47]">Unique paid students</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-[#627D98] uppercase">
              Unique Attempted
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">
              {analyticsSummary.total_unique_students_attempted}
            </p>
            <p className="text-[11px] text-[#627D98]">Unique students</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-[#627D98] uppercase">
              Unique Submitted
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#0D7A5F]">
              {analyticsSummary.total_unique_students_submitted}
            </p>
            <p className="text-[11px] text-[#627D98]">Unique students</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-[#627D98] uppercase">Total Attempts</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">
              {analyticsSummary.total_attempts}
            </p>
          </div>
          <div className="rounded-xl border border-[#BFE3D8] bg-[#EDF7F4] p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-[#095C47] uppercase">Net Revenue</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">
              ₹{((analyticsSummary.total_revenue_paise ?? 0) / 100).toFixed(0)}
            </p>
            <p className="text-[11px] text-rose-700">
              Refunds: ₹{((analyticsSummary.total_refund_paise ?? 0) / 100).toFixed(0)}
            </p>
          </div>
        </div>
      ) : null}

      {/* Offers & Multi-Test Pricing */}
      <MtOffersManager
        tests={tests.map((t) => ({
          id: t.id,
          title: t.title,
          price_paise: t.price_paise,
          status: t.status,
        }))}
      />

      {/* Tests List & Test-Wise Analytics */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#0B1F3A]">
            Test &amp; Bundle Analytics
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {tests.some((t) => t.category === 'NORCET PYQ') ? (
              <button
                type="button"
                onClick={() => setShowIndividualPyq((prev) => !prev)}
                className="rounded-lg border border-[#007AFF]/40 bg-[#007AFF]/5 px-3 py-1.5 text-xs font-semibold text-[#007AFF] hover:bg-[#007AFF]/10"
              >
                {showIndividualPyq
                  ? 'Hide Individual PYQ Tests ▲'
                  : `See Analytics for Each Test (${tests.filter((t) => t.category === 'NORCET PYQ').length} PYQ Papers) ▼`}
              </button>
            ) : null}
            <button
              type="button"
              disabled={loadingList || refreshingList}
              onClick={() => {
                setRefreshingList(true);
                void loadTests();
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-60"
            >
              {refreshingList ? 'Refreshing...' : '↻ Refresh Analytics'}
            </button>
          </div>
        </div>
        {loadingList ? (
          <p className="mt-3 text-sm text-[#627D98]">Loading mock tests...</p>
        ) : tests.length === 0 ? (
          <p className="mt-3 text-sm text-[#627D98]">
            No `mt_tests` created yet. Create a draft above (make sure migration `008_mt_foundation.sql` has been run in Supabase).
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-[#627D98] uppercase">
                  <th className="px-3 py-2">Title</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Price</th>
                  <th className="px-3 py-2">Qs</th>
                  <th className="px-3 py-2">Bought</th>
                  <th className="px-3 py-2">Unique Attempted</th>
                  <th className="px-3 py-2">Unique Submitted</th>
                  <th className="px-3 py-2">Best / Avg Score</th>
                  <th className="px-3 py-2">Revenue</th>
                  <th className="px-3 py-2">Total Attempts</th>
                  <th className="px-3 py-2 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!showIndividualPyq
                  ? bundleAnalytics.map((b) => (
                      <tr key={`bundle-${b.id}`} className="bg-sky-50/40 hover:bg-sky-50">
                        <td className="px-3 py-2.5">
                          <p className="font-bold text-[#0B1F3A]">
                            {b.title}
                            <span className="ml-2 rounded-full bg-[#007AFF]/10 px-2 py-0.5 text-[10px] font-bold text-[#007AFF] uppercase">
                              Bundle ({b.test_count} tests)
                            </span>
                          </p>
                          <p className="text-xs text-[#627D98]">{b.slug}</p>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-emerald-800">
                            {b.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-medium">
                          ₹{(b.price_paise / 100).toFixed(0)}
                        </td>
                        <td className="px-3 py-2.5">{b.question_count}</td>
                        <td className="px-3 py-2.5 font-semibold text-[#095C47]">
                          {b.unique_bought}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-[#0B1F3A]">
                          {b.unique_attempted}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-semibold text-[#0D7A5F]">
                            {b.unique_submitted}
                          </span>
                          <span className="ml-1.5 text-[11px] text-[#627D98]">
                            ({b.completion_rate}%)
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-[#0B1F3A]">
                          {b.best_score !== null ? b.best_score : '—'}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-bold text-[#095C47]">
                            ₹{(b.revenue_paise / 100).toFixed(0)}
                          </span>
                          {b.refund_paise > 0 ? (
                            <span className="ml-1 text-[11px] text-rose-700">
                              (-₹{(b.refund_paise / 100).toFixed(0)})
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-2.5">{b.attempt_count}</td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setShowIndividualPyq(true)}
                            className="rounded-lg border border-[#007AFF]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#007AFF] hover:bg-sky-50"
                          >
                            See Each Test
                          </button>
                        </td>
                      </tr>
                    ))
                  : null}
                {tests
                  .filter((t) => showIndividualPyq || t.category !== 'NORCET PYQ')
                  .map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => {
                      setSelectedId(t.id);
                      setTab('analytics');
                      void loadDetail(t.id);
                    }}
                    className={`cursor-pointer ${
                      selectedId === t.id ? 'bg-[#EDF7F4]/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#0B1F3A]">{t.title}</p>
                      <p className="text-xs text-[#627D98]">{t.slug}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                          t.status === 'published'
                            ? 'bg-emerald-100 text-emerald-800'
                            : t.status === 'closed'
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-medium">
                      {t.price_paise === 0 ? 'Free' : `₹${(t.price_paise / 100).toFixed(0)}`}
                    </td>
                    <td className="px-3 py-2.5">{t.question_count}</td>
                    <td className="px-3 py-2.5 font-semibold text-[#095C47]">
                      {t.unique_bought ?? 0}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#0B1F3A]">
                      {t.unique_attempted ?? 0}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-semibold text-[#0D7A5F]">
                        {t.unique_submitted ?? 0}
                      </span>
                      <span className="ml-1.5 text-[11px] text-[#627D98]">
                        ({t.completion_rate ?? 0}%)
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-semibold text-[#0B1F3A]">
                        {t.best_score !== null && t.best_score !== undefined ? t.best_score : '—'}
                      </span>
                      {t.avg_score !== null && t.avg_score !== undefined ? (
                        <span className="ml-1.5 text-[11px] text-[#627D98]">
                          (avg {t.avg_score})
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-bold text-[#095C47]">
                        ₹{((t.revenue_paise ?? 0) / 100).toFixed(0)}
                      </span>
                      {(t.refund_paise ?? 0) > 0 ? (
                        <span className="ml-1 text-[11px] text-rose-700">
                          (-₹{((t.refund_paise ?? 0) / 100).toFixed(0)})
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5">
                      <span>{t.attempt_count}</span>
                      {(t.in_progress_count ?? 0) > 0 ? (
                        <span className="ml-1 text-[11px] text-amber-700">
                          ({t.in_progress_count} active)
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(t.id);
                          setTab('analytics');
                          void loadDetail(t.id);
                        }}
                        className="rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#17355E]"
                      >
                        Analytics / Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selected Test Editor */}
      {detail ? (
        <div className="rounded-2xl border border-[#BFE3D8] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-xl font-bold text-[#0B1F3A]">{detail.title}</h2>
              <p className="text-xs text-[#627D98]">
                Status: <strong>{detail.status}</strong> · Questions: <strong>{questions.length}</strong> · Attempts:{' '}
                <strong>{attemptCount}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {detail.status !== 'published' ? (
                <button
                  type="button"
                  onClick={() => void handlePublishOrClose('publish')}
                  className="rounded-full bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095C47]"
                >
                  Publish Test
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handlePublishOrClose('close')}
                  className="rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Close Test
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 border-b border-slate-100 pb-3">
            {(['analytics', 'settings', 'questions', 'csv'] as const).map((tKey) => (
              <button
                key={tKey}
                type="button"
                onClick={() => setTab(tKey)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase ${
                  tab === tKey
                    ? 'bg-[#0B1F3A] text-white'
                    : 'border border-slate-200 bg-white text-[#486581]'
                }`}
              >
                {tKey === 'analytics'
                  ? 'Analytics'
                  : tKey === 'csv'
                    ? 'CSV Import'
                    : tKey === 'questions'
                      ? `Questions (${questions.length})`
                      : 'Settings'}
              </button>
            ))}
          </div>

          {tab === 'analytics' && testAnalytics ? (
            <div className="mt-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#627D98]">
                  Test-level analytics snapshot (fetched on click, zero polling).
                </p>
                <button
                  type="button"
                  onClick={() => void loadDetail(detail.id)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                >
                  ↻ Refresh Test Analytics
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-xl border border-[#BFE3D8] bg-[#EDF7F4] p-4">
                  <p className="text-[11px] font-bold text-[#095C47] uppercase">
                    Test Revenue
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">
                    ₹{((testAnalytics.revenue_paise ?? 0) / 100).toFixed(0)}
                  </p>
                  <p className="text-[11px] text-[#095C47]">
                    {testAnalytics.unique_bought ?? 0} bought × ₹10
                  </p>
                  <p className="text-[11px] text-rose-700">
                    Refunded: ₹{((testAnalytics.refund_paise ?? 0) / 100).toFixed(0)}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                  <p className="text-[11px] font-bold text-amber-800 uppercase">
                    Active Students Now
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-900">
                    {testAnalytics.active_students_now}
                  </p>
                  <p className="text-[11px] text-amber-700">
                    Currently inside {detail.duration_min}-min exam window
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-bold text-[#627D98] uppercase">
                    Unique Students Attempted
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#0B1F3A]">
                    {testAnalytics.unique_attempted}
                  </p>
                  <p className="text-[11px] text-[#627D98]">
                    {testAnalytics.total_attempts} total attempts
                  </p>
                </div>

                <div className="rounded-xl border border-[#BFE3D8] bg-[#EDF7F4] p-4">
                  <p className="text-[11px] font-bold text-[#095C47] uppercase">
                    Unique Students Submitted
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-[#0D7A5F]">
                    {testAnalytics.unique_submitted}
                  </p>
                  <p className="text-[11px] text-[#095C47]">
                    {testAnalytics.completion_rate}% completion rate
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-bold text-[#627D98] uppercase">
                    Best / Avg / Low Score
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#0B1F3A]">
                    {testAnalytics.best_score !== null ? testAnalytics.best_score : '—'}{' '}
                    <span className="text-xs font-semibold text-[#627D98]">
                      / {testAnalytics.avg_score !== null ? testAnalytics.avg_score : '—'} /{' '}
                      {testAnalytics.lowest_score !== null ? testAnalytics.lowest_score : '—'}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#627D98]">
                    Avg Accuracy:{' '}
                    {testAnalytics.avg_accuracy !== null
                      ? `${testAnalytics.avg_accuracy}%`
                      : '—'}
                  </p>
                </div>
              </div>

              <AdminPaidStudentsCard
                key={`paid-${detail.id}`}
                testId={detail.id}
                title={`Paid Students — ${detail.title}`}
              />

              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#0B1F3A]">
                      Students &amp; 1st Attempt Marks
                    </h3>
                    <p className="text-[11px] text-[#627D98]">
                      Loaded on demand — no student list data is fetched until you click Show.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={loadingStudents}
                    onClick={() => void handleShowStudents(detail.id)}
                    className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#17355E] disabled:opacity-60"
                  >
                    {loadingStudents
                      ? 'Loading Students...'
                      : studentList !== null
                        ? '↻ Refresh Students List'
                        : 'Show Students List'}
                  </button>
                </div>

                {studentList !== null ? (
                  studentList.length === 0 ? (
                    <p className="text-xs text-[#627D98]">
                      No students have attempted this test yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[11px] font-semibold text-[#627D98] uppercase">
                          <tr>
                            <th className="px-3 py-2">#</th>
                            <th className="px-3 py-2">Student Name (Click for Activity)</th>
                            <th className="px-3 py-2">1st Attempt Marks</th>
                            <th className="px-3 py-2">C / W</th>
                            <th className="px-3 py-2">Accuracy</th>
                            <th className="px-3 py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {studentList.map((st, idx) => (
                            <tr
                              key={st.student_id}
                              className={
                                selectedStudentActivity?.student.student_id === st.student_id
                                  ? 'bg-[#EDF7F4]'
                                  : 'hover:bg-slate-50'
                              }
                            >
                              <td className="px-3 py-2 font-semibold text-[#627D98]">{idx + 1}</td>
                              <td className="px-3 py-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleLoadStudentActivity(detail.id, st.student_id)
                                  }
                                  className="text-left font-bold text-[#0D7A5F] underline-offset-2 hover:underline"
                                >
                                  {st.full_name}
                                </button>
                                <p className="text-[11px] text-[#627D98]">{st.email}</p>
                              </td>
                              <td className="px-3 py-2 font-extrabold text-[#0B1F3A]">
                                {st.first_attempt_marks !== null ? st.first_attempt_marks : '—'}
                              </td>
                              <td className="px-3 py-2">
                                {st.correct !== null ? `${st.correct} / ${st.wrong ?? 0}` : '—'}
                              </td>
                              <td className="px-3 py-2">
                                {st.accuracy !== null ? `${st.accuracy}%` : '—'}
                              </td>
                              <td className="px-3 py-2">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    st.first_attempt_status === 'in_progress'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {st.first_attempt_status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                ) : null}

                {loadingStudentActivity ? (
                  <p className="text-xs font-medium text-[#486581]">Loading student activity...</p>
                ) : null}

                {selectedStudentActivity && !loadingStudentActivity ? (
                  <div className="space-y-3 rounded-xl border border-[#BFE3D8] bg-white p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <p className="text-sm font-bold text-[#0B1F3A]">
                          {selectedStudentActivity.student.full_name} (
                          {selectedStudentActivity.student.student_code})
                        </p>
                        <p className="text-xs text-[#627D98]">
                          {selectedStudentActivity.student.email}
                          {selectedStudentActivity.student.phone
                            ? ` · ${selectedStudentActivity.student.phone}`
                            : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedStudentActivity(null)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#486581] hover:bg-slate-50"
                      >
                        Close Activity
                      </button>
                    </div>

                    <div className="grid gap-3 text-xs sm:grid-cols-2">
                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="font-bold text-[#0B1F3A]">Access &amp; Payment</p>
                        <p className="mt-1 text-[#486581]">
                          Access:{' '}
                          {selectedStudentActivity.access &&
                          !selectedStudentActivity.access.revoked_at
                            ? `Granted (${new Date(
                                selectedStudentActivity.access.granted_at
                              ).toLocaleString('en-IN')})`
                            : 'Free / No active paid grant'}
                        </p>
                        {selectedStudentActivity.orders.length > 0 ? (
                          <p className="mt-1 text-[#486581]">
                            Latest Order: {selectedStudentActivity.orders[0].id} — ₹
                            {(selectedStudentActivity.orders[0].amount_paise / 100).toFixed(0)} (
                            {selectedStudentActivity.orders[0].status})
                          </p>
                        ) : null}
                      </div>

                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="font-bold text-[#0B1F3A]">
                          Attempts History ({selectedStudentActivity.attempts.length})
                        </p>
                        <ul className="mt-1 space-y-1 text-[#486581]">
                          {selectedStudentActivity.attempts.map((a) => (
                            <li key={a.id}>
                              <strong>Attempt #{a.attempt_no}</strong>{' '}
                              {a.ranked ? '(Official)' : '(Practice)'}:{' '}
                              {a.score !== null ? `${a.score} marks` : a.status} · C/W:{' '}
                              {a.correct ?? 0}/{a.wrong ?? 0} · Tab switches:{' '}
                              {a.tab_hidden_count ?? 0}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {tab === 'settings' ? (
            <form onSubmit={handleSaveSettings} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#243B53]">Title</label>
                <input
                  type="text"
                  value={detail.title}
                  onChange={(e) => setDetail({ ...detail, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#243B53]">Duration (Min)</label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={detail.duration_min}
                  onChange={(e) => setDetail({ ...detail, duration_min: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#243B53]">Price (Paise, 1000 = ₹10)</label>
                <input
                  type="number"
                  min={0}
                  value={detail.price_paise}
                  onChange={(e) => setDetail({ ...detail, price_paise: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#243B53]">Marks Correct (+)</label>
                <input
                  type="number"
                  step="0.01"
                  value={detail.marks_correct}
                  onChange={(e) => setDetail({ ...detail, marks_correct: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#243B53]">Marks Negative (-)</label>
                <input
                  type="number"
                  step="0.01"
                  value={detail.marks_negative}
                  onChange={(e) => setDetail({ ...detail, marks_negative: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#243B53]">Answer Review Release</label>
                <select
                  value={detail.answers_release}
                  onChange={(e) =>
                    setDetail({
                      ...detail,
                      answers_release: e.target.value as 'after_submit' | 'after_window',
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="after_window">After Test Window Closes</option>
                  <option value="after_submit">Immediately After Submit</option>
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-semibold text-[#243B53]">Cashfree Payment Form URL</label>
                <input
                  type="url"
                  value={detail.payment_url || ''}
                  onChange={(e) => setDetail({ ...detail, payment_url: e.target.value })}
                  placeholder="https://payments.cashfree.com/forms?code=MEDMINDSETWITHLX"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <button
                  type="submit"
                  className="rounded-full bg-[#0D7A5F] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#095C47]"
                >
                  Save Settings
                </button>
              </div>
              <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2 lg:col-span-3">
                <p className="text-xs font-bold text-[#0B1F3A]">Manual Student Access Unlock / Revoke</p>
                <p className="mt-0.5 text-xs text-[#627D98]">
                  Grant or revoke access for a student by their Google Sign-In email.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <input
                    type="email"
                    value={accessEmail}
                    onChange={(e) => setAccessEmail(e.target.value)}
                    placeholder="student@gmail.com"
                    className="min-w-[220px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={grantingAccess || !accessEmail.trim()}
                    onClick={() => void handleAccessAction('grant')}
                    className="rounded-xl bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    Grant Access
                  </button>
                  <button
                    type="button"
                    disabled={grantingAccess || !accessEmail.trim()}
                    onClick={() => void handleAccessAction('revoke')}
                    className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"
                  >
                    Revoke
                  </button>
                </div>
              </div>

              <AdminPaidStudentsCard
                key={`paid-${detail.id}`}
                testId={detail.id}
                title={`Paid Students — ${detail.title}`}
              />
            </form>
          ) : null}

          {tab === 'questions' ? (
            <div className="mt-5 space-y-6">
              <form onSubmit={handleSaveQuestion} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0B1F3A]">
                    {editingQId ? 'Edit Question' : 'Add Question'}
                  </h3>
                  {editingQId ? (
                    <button
                      type="button"
                      onClick={resetQuestionForm}
                      className="text-xs font-semibold text-[#486581] underline"
                    >
                      Cancel Edit
                    </button>
                  ) : null}
                </div>
                <textarea
                  required
                  rows={2}
                  value={qBody}
                  onChange={(e) => setQBody(e.target.value)}
                  placeholder="Question text..."
                  disabled={Boolean(editingQId && attemptCount > 0)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <input required value={qOptA} onChange={(e) => setQOptA(e.target.value)} placeholder="Option A" disabled={Boolean(editingQId && attemptCount > 0)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100" />
                  <input required value={qOptB} onChange={(e) => setQOptB(e.target.value)} placeholder="Option B" disabled={Boolean(editingQId && attemptCount > 0)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100" />
                  <input required value={qOptC} onChange={(e) => setQOptC(e.target.value)} placeholder="Option C" disabled={Boolean(editingQId && attemptCount > 0)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100" />
                  <input required value={qOptD} onChange={(e) => setQOptD(e.target.value)} placeholder="Option D" disabled={Boolean(editingQId && attemptCount > 0)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100" />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <select value={qCorrect} onChange={(e) => setQCorrect(e.target.value as 'a' | 'b' | 'c' | 'd')} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                    <option value="a">Correct: A</option>
                    <option value="b">Correct: B</option>
                    <option value="c">Correct: C</option>
                    <option value="d">Correct: D</option>
                  </select>
                  <select value={qStatus} onChange={(e) => setQStatus(e.target.value as 'active' | 'bonus' | 'dropped')} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                    <option value="active">Status: Active</option>
                    <option value="bonus">Status: Bonus</option>
                    <option value="dropped">Status: Dropped</option>
                  </select>
                  <input value={qSubject} onChange={(e) => setQSubject(e.target.value)} placeholder="Subject (optional)" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
                </div>
                <input value={qExplanation} onChange={(e) => setQExplanation(e.target.value)} placeholder="Explanation (optional)" className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" />
                <button
                  type="submit"
                  disabled={savingQ}
                  className="rounded-full bg-[#0D7A5F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#095C47]"
                >
                  {savingQ ? 'Saving...' : editingQId ? 'Update Question' : 'Add Question'}
                </button>
              </form>

              <div className="space-y-3">
                {questions.map((q) => (
                  <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#0B1F3A]">
                        #{q.position} {q.body}
                      </p>
                      <div className="flex shrink-0 gap-2 text-xs">
                        <button type="button" onClick={() => startEditQuestion(q)} className="font-semibold text-[#0D7A5F]">Edit</button>
                        {attemptCount === 0 ? (
                          <button type="button" onClick={() => void handleDeleteQuestion(q.id)} className="font-semibold text-rose-600">Delete</button>
                        ) : null}
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-[#627D98]">
                      Correct: <strong>{q.correct_option.toUpperCase()}</strong> · Status: {q.status}
                      {q.subject ? ` · ${q.subject}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {tab === 'csv' ? (
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#486581]">
                  Max 500 rows, 1 MB. Required header: <code>question_text,option_a,option_b,option_c,option_d,correct_option,explanation,subject,image_url</code>
                </p>
                <button
                  type="button"
                  onClick={downloadTemplate}
                  className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-[#0B1F3A]"
                >
                  Download CSV Template
                </button>
              </div>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setCsvText(await file.text());
                    setDryRun(null);
                  }
                }}
                className="block text-xs text-[#486581]"
              />
              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => {
                  setCsvText(e.target.value);
                  setDryRun(null);
                }}
                placeholder="Paste CSV content here or upload a .csv file above..."
                className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={importing || !csvText.trim()}
                  onClick={() => void handleCsvAction('dry_run')}
                  className="rounded-full bg-[#0B1F3A] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  Dry Run (Validate)
                </button>
                {dryRun && dryRun.errors.length === 0 && dryRun.validCount > 0 ? (
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => void handleCsvAction('commit')}
                    className="rounded-full bg-[#0D7A5F] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    Commit Import ({dryRun.validCount} Questions)
                  </button>
                ) : null}
              </div>

              {dryRun ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p className="font-semibold text-[#0B1F3A]">
                    Dry Run: {dryRun.validCount} / {dryRun.totalRows} valid rows · {dryRun.errors.length} error(s)
                  </p>
                  {dryRun.warnings.map((w, i) => (
                    <p key={i} className="mt-1 text-amber-700">⚠ {w}</p>
                  ))}
                  {dryRun.errors.map((err, i) => (
                    <p key={i} className="mt-1 text-rose-700">
                      Row {err.rowNumber} ({err.column}): {err.reason}
                    </p>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
