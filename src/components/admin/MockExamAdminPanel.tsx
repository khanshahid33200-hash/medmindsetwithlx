'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

interface AdminMockTestMeta {
  id: string;
  slug: string;
  title: string;
  duration_minutes: number;
  plus_marks: number;
  minus_marks: number;
  total_questions: number;
  is_open: boolean;
  access_code: string;
  one_attempt: boolean;
  show_review: boolean;
}

interface AdminMockAttempt {
  id: string;
  student_name: string;
  phone: string;
  email: string;
  city: string;
  status: string;
  started_at: number;
  submitted_at: number | null;
  time_taken_ms: number | null;
  answered_count: number;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  score: number;
  is_late: boolean;
}

export function MockExamAdminPanel({ slug = 'gims-mock-1' }: { slug?: string }) {
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(true);
  const [test, setTest] = useState<AdminMockTestMeta | null>(null);
  const [attempts, setAttempts] = useState<AdminMockAttempt[]>([]);
  const [accessCode, setAccessCode] = useState('');
  const [isOpen, setIsOpen] = useState(true);
  const [oneAttempt, setOneAttempt] = useState(false);
  const [showReview, setShowReview] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/mock-exam?slug=${encodeURIComponent(slug)}`);
      const json = (await res.json()) as {
        initialized?: boolean;
        test?: AdminMockTestMeta;
        attempts?: AdminMockAttempt[];
        error?: string;
      };
      if (json.initialized === false) {
        setInitialized(false);
        setMessage(json.error || 'Run 006_mock_exam_system.sql in Supabase.');
        return;
      }
      if (json.test) {
        setInitialized(true);
        setTest(json.test);
        setIsOpen(json.test.is_open);
        setAccessCode(json.test.access_code || '');
        setOneAttempt(json.test.one_attempt);
        setShowReview(json.test.show_review);
        setAttempts(json.attempts ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch(`/api/admin/mock-exam?slug=${encodeURIComponent(slug)}`);
        const json = (await res.json()) as {
          initialized?: boolean;
          test?: AdminMockTestMeta;
          attempts?: AdminMockAttempt[];
          error?: string;
        };
        if (cancelled) return;
        if (json.initialized === false) {
          setInitialized(false);
          setMessage(json.error || 'Run 006_mock_exam_system.sql in Supabase.');
          return;
        }
        if (json.test) {
          setInitialized(true);
          setTest(json.test);
          setIsOpen(json.test.is_open);
          setAccessCode(json.test.access_code || '');
          setOneAttempt(json.test.one_attempt);
          setShowReview(json.test.show_review);
          setAttempts(json.attempts ?? []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/mock-exam', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'settings',
          slug,
          is_open: isOpen,
          access_code: accessCode,
          one_attempt: oneAttempt,
          show_review: showReview,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      setMessage(json.ok ? 'Mock exam settings saved.' : json.error || 'Failed to save.');
      if (json.ok) void load();
    } finally {
      setSaving(false);
    }
  }

  async function deleteAttempt(id: string) {
    const res = await fetch('/api/admin/mock-exam', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'delete', slug, id }),
    });
    if (res.ok) {
      setAttempts((prev) => prev.filter((a) => a.id !== id));
      setMessage('Attempt deleted.');
    }
  }

  function exportCsv() {
    const header = [
      'Name',
      'Phone',
      'Email',
      'City',
      'Status',
      'Score',
      'Correct',
      'Wrong',
      'Skipped',
      'Answered',
    ];
    const rows = attempts.map((a) => [
      `"${(a.student_name || '').replace(/"/g, '""')}"`,
      a.phone,
      `"${(a.email || '').replace(/"/g, '""')}"`,
      `"${(a.city || '').replace(/"/g, '""')}"`,
      a.status,
      a.score,
      a.correct_count,
      a.wrong_count,
      a.skipped_count,
      a.answered_count,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading && !test && initialized) {
    return (
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-[#486581]">
        Loading Live Mock Exam Panel...
      </div>
    );
  }

  if (!initialized) {
    return (
      <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <h2 className="text-lg font-bold text-[#0B1F3A]">Live Mock Exam (Test #1 Setup)</h2>
        <p className="mt-1 text-sm text-[#486581]">
          {message || 'Run supabase/migrations/006_mock_exam_system.sql in Supabase SQL Editor.'}
        </p>
      </div>
    );
  }

  return (
    <section className="mb-10 rounded-2xl border border-[#BFE3D8] bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className="rounded-full bg-[#EDF7F4] px-3 py-1 text-xs font-bold text-[#095C47]">
            Live Mock Exam #1 · {test?.total_questions ?? 100} MCQs
          </span>
          <h2 className="mt-2 text-xl font-bold text-[#0B1F3A]">
            {test?.title || 'GIMS Mock Test – 1'}
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/mock-tests/${slug}`}
            target="_blank"
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
          >
            Open Test Page ↗
          </Link>
          <Link
            href={`/mock-tests/${slug}/ranks`}
            target="_blank"
            className="rounded-full border border-[#BFE3D8] bg-[#EDF7F4] px-4 py-2 text-xs font-semibold text-[#095C47]"
          >
            Live Rank List ↗
          </Link>
          {attempts.length > 0 ? (
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-full bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white"
            >
              Export CSV ({attempts.length})
            </button>
          ) : null}
        </div>
      </div>

      {message ? (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
          {message}
        </div>
      ) : null}

      <form onSubmit={saveSettings} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-[#0B1F3A]">
          <input
            type="checkbox"
            checked={isOpen}
            onChange={(e) => setIsOpen(e.target.checked)}
            className="h-4 w-4 accent-[#0D7A5F]"
          />
          Test Open for Students
        </label>

        <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-[#0B1F3A]">
          <input
            type="checkbox"
            checked={oneAttempt}
            onChange={(e) => setOneAttempt(e.target.checked)}
            className="h-4 w-4 accent-[#0D7A5F]"
          />
          One Attempt Only
        </label>

        <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-[#0B1F3A]">
          <input
            type="checkbox"
            checked={showReview}
            onChange={(e) => setShowReview(e.target.checked)}
            className="h-4 w-4 accent-[#0D7A5F]"
          />
          Show Answer Key Review
        </label>

        <div className="flex gap-2">
          <input
            type="text"
            value={accessCode}
            onChange={(e) => setAccessCode(e.target.value)}
            placeholder="Access code (optional)"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="shrink-0 rounded-xl bg-[#0D7A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>

      <div className="mt-6">
        <h3 className="text-sm font-bold text-[#0B1F3A]">
          Recent Student Attempts ({attempts.length})
        </h3>
        {attempts.length === 0 ? (
          <p className="mt-2 text-xs text-[#627D98]">No student attempts recorded yet.</p>
        ) : (
          <div className="mt-3 max-h-80 overflow-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-semibold text-[#627D98] uppercase">
                <tr>
                  <th className="px-3 py-2.5">Student</th>
                  <th className="px-3 py-2.5">Mobile</th>
                  <th className="px-3 py-2.5">City</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Score</th>
                  <th className="px-3 py-2.5">C / W / S</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-semibold text-[#0B1F3A]">{a.student_name}</td>
                    <td className="px-3 py-2.5 text-[#486581]">{a.phone}</td>
                    <td className="px-3 py-2.5 text-[#486581]">{a.city}</td>
                    <td className="px-3 py-2.5">{a.status}</td>
                    <td className="px-3 py-2.5 font-bold text-[#0D7A5F]">{a.score}</td>
                    <td className="px-3 py-2.5 text-[#486581]">
                      {a.correct_count} / {a.wrong_count} / {a.skipped_count}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteAttempt(a.id)}
                        className="font-semibold text-rose-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
