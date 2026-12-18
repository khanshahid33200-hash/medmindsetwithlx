'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

interface ReviewItem {
  id: string;
  subject: string | null;
  body: string;
  image_url: string | null;
  options: Array<{ id: string; text: string }>;
  status: string;
  student_option: string | null;
  correct_option: string;
  explanation: string | null;
}

interface ResultPayload {
  attempt_id: string;
  attempt_no: number;
  test: {
    id: string;
    slug: string;
    title: string;
    marks_correct: number;
    marks_negative: number;
    ends_at: string | null;
    answers_release: string;
  };
  status: string;
  ranked: boolean;
  score: number;
  max_marks: number;
  correct: number;
  wrong: number;
  unattempted: number;
  accuracy: number;
  percentage: number;
  rank: number | null;
  total_ranked: number;
  review_unlocked: boolean;
  review: ReviewItem[] | null;
}

export function MtResultClient({ slug, attemptId }: { slug: string; attemptId: string }) {
  const [data, setData] = useState<ResultPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'correct' | 'wrong' | 'unattempted'>('all');
  const [privacyShield, setPrivacyShield] = useState(false);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') setPrivacyShield(true);
    };
    const onBlur = () => setPrivacyShield(true);
    const onCopyCut = (e: ClipboardEvent) => e.preventDefault();
    const onKeys = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === 'PrintScreen' || (e.shiftKey && (e.metaKey || e.ctrlKey) && k === 's')) {
        setPrivacyShield(true);
        try {
          void navigator.clipboard?.writeText('');
        } catch {}
      }
      if ((e.ctrlKey || e.metaKey) && ['c', 'p', 's', 'u'].includes(k)) {
        e.preventDefault();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    document.addEventListener('copy', onCopyCut);
    document.addEventListener('cut', onCopyCut);
    window.addEventListener('keydown', onKeys);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('copy', onCopyCut);
      document.removeEventListener('cut', onCopyCut);
      window.removeEventListener('keydown', onKeys);
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/mt/attempts/${encodeURIComponent(attemptId)}/result`);
        const json = (await res.json()) as ResultPayload & { error?: { message: string } };
        if (!active) return;
        if (!res.ok) {
          setError(json.error?.message || 'Could not load result.');
        } else {
          setData(json);
        }
      } catch {
        if (active) setError('Network error loading result.');
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [attemptId]);

  const filteredReview = useMemo(() => {
    if (!data?.review) return [];
    return data.review.filter((item) => {
      if (filter === 'all') return true;
      if (filter === 'unattempted') return !item.student_option;
      if (filter === 'correct') return item.student_option === item.correct_option;
      return Boolean(item.student_option) && item.student_option !== item.correct_option;
    });
  }, [data, filter]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-rose-50 p-7 text-center">
        <p className="text-sm font-semibold text-rose-900">{error}</p>
        <Link
          href={`/mock-tests/exam/${slug}`}
          className="mt-4 inline-flex rounded-full bg-[#0B1F3A] px-5 py-2 text-xs font-semibold text-white"
        >
          ← Back to Test
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-[#486581]">Loading scorecard...</p>
      </div>
    );
  }

  return (
    <div
      className="mt-exam-protected space-y-6 select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {privacyShield ? (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black p-6 text-center text-white">
          <p className="text-lg font-bold">Answer Key Screen Protected</p>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300">
            Answer key content is hidden while the window is unfocused or capture keys are pressed.
          </p>
          <button
            type="button"
            onClick={() => setPrivacyShield(false)}
            className="mt-5 min-h-[44px] rounded-full bg-[#15803D] px-6 text-sm font-semibold text-white hover:bg-[#166534]"
          >
            Resume Answer Key View
          </button>
        </div>
      ) : null}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex rounded-full bg-[#EDF7F4] px-3 py-1 text-xs font-bold text-[#095C47]">
              {data.ranked ? 'Official Ranked Attempt' : `Practice Attempt #${data.attempt_no}`}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
              {data.test.title}
            </h1>
            <p className="mt-1 text-xs text-[#627D98]">
              {data.ranked && data.rank
                ? `Official Rank: #${data.rank} of ${data.total_ranked}`
                : 'Practice attempt (does not affect official leaderboard)'}
            </p>
          </div>

          <div className="rounded-2xl border border-[#BFE3D8] bg-[#EDF7F4] px-6 py-4 text-right">
            <p className="text-xs font-semibold text-[#095C47] uppercase">Score</p>
            <p className="mt-1 text-3xl font-extrabold text-[#0B1F3A]">
              {data.score}{' '}
              <span className="text-base font-semibold text-[#486581]">/ {data.max_marks}</span>
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
            <p className="text-xs font-semibold text-emerald-800">Correct</p>
            <p className="mt-1 text-xl font-bold text-emerald-950">{data.correct}</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5">
            <p className="text-xs font-semibold text-rose-800">Wrong</p>
            <p className="mt-1 text-xl font-bold text-rose-950">{data.wrong}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-600">Unattempted</p>
            <p className="mt-1 text-xl font-bold text-[#0B1F3A]">{data.unattempted}</p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-3.5">
            <p className="text-xs font-semibold text-sky-800">Accuracy</p>
            <p className="mt-1 text-xl font-bold text-[#0B1F3A]">{data.accuracy}%</p>
          </div>
          <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:col-span-1">
            <p className="text-xs font-semibold text-slate-600">Percentage</p>
            <p className="mt-1 text-xl font-bold text-[#0B1F3A]">{data.percentage}%</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="min-h-[44px] inline-flex items-center rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50"
          >
            ← Student Dashboard
          </Link>
          <Link
            href={`/mock-tests/exam/${slug}/leaderboard`}
            className="min-h-[44px] inline-flex items-center rounded-full bg-[#0D7A5F] px-5 text-sm font-semibold text-white hover:bg-[#095C47]"
          >
            Leaderboard →
          </Link>
          <Link
            href={`/mock-tests/exam/${slug}`}
            className="min-h-[44px] inline-flex items-center rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50"
          >
            Attempt Again (Practice)
          </Link>
        </div>
      </div>

      {data.review_unlocked && data.review ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Answer Review</h2>
            <div className="flex flex-wrap gap-2">
              {(['all', 'wrong', 'correct', 'unattempted'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold capitalize ${
                    filter === f
                      ? 'bg-[#0B1F3A] text-white'
                      : 'border border-slate-200 bg-white text-[#486581]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {filteredReview.map((item, i) => {
              const isCorrectAns = item.student_option === item.correct_option;
              const isSkipped = !item.student_option;
              return (
                <div key={item.id} className="rounded-2xl border border-slate-200 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0D7A5F]">
                      Q{i + 1}.{item.subject ? ` (${item.subject})` : ''}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span
                        className={`rounded-full px-2.5 py-0.5 uppercase ${
                          isSkipped
                            ? 'bg-slate-100 text-slate-600'
                            : isCorrectAns
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {isSkipped
                          ? 'Unattempted'
                          : isCorrectAns
                            ? `Your Answer: ${item.student_option?.toUpperCase()} (Correct)`
                            : `Your Answer: ${item.student_option?.toUpperCase()} (Wrong)`}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-800 uppercase ring-1 ring-emerald-200">
                        Right Answer: {item.correct_option.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#0B1F3A]">{item.body}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {item.options.map((opt) => {
                      const isCorrect = opt.id === item.correct_option;
                      const isStudent = opt.id === item.student_option;
                      return (
                        <div
                          key={opt.id}
                          className={`rounded-xl border px-3 py-2 text-xs ${
                            isCorrect
                              ? 'border-emerald-400 bg-emerald-50 font-semibold text-emerald-950'
                              : isStudent
                                ? 'border-rose-300 bg-rose-50 text-rose-900'
                                : 'border-slate-200 bg-slate-50 text-[#486581]'
                          }`}
                        >
                          <span className="mr-1.5 font-bold uppercase">{opt.id}.</span>
                          {opt.text}
                          {isCorrect ? ' ✓ (Right Answer)' : isStudent ? ' ✗ (Your Choice)' : ''}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs leading-relaxed text-[#0B1F3A]">
                    <p className="font-bold text-sky-900">Rationale &amp; Basics:</p>
                    <p className="mt-1 text-[#243B53]">
                      {item.explanation ||
                        `Correct option is ${item.correct_option.toUpperCase()}: ${
                          item.options.find((o) => o.id === item.correct_option)?.text ?? ''
                        }`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          Answer review unlocks after the test window closes
          {data.test.ends_at
            ? ` on ${new Date(data.test.ends_at).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}`
            : '.'}
        </div>
      )}
    </div>
  );
}
