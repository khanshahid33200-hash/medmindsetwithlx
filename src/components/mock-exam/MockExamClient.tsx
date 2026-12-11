'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MockAttemptResult, SanitizedMockQuestion } from '@/lib/mock-exam';

interface TestMeta {
  id: string;
  slug: string;
  title: string;
  examTitle: string;
  tagline: string;
  section: string;
  note: string;
  durationMin: number;
  durationMs: number;
  plus: number;
  minus: number;
  total: number;
}

interface ExamInitPayload {
  test: TestMeta;
  questions: SanitizedMockQuestion[];
  open: boolean;
  needsCode: boolean;
  oneAttempt: boolean;
  error?: string;
}

interface MockExamClientProps {
  slug: string;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

function formatClock(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

export function MockExamClient({ slug }: MockExamClientProps) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [examData, setExamData] = useState<ExamInitPayload | null>(null);

  // Registration state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [code, setCode] = useState('');
  const [starting, setStarting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Active attempt state
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [serverOffsetMs, setServerOffsetMs] = useState<number>(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingMs, setRemainingMs] = useState<number>(0);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Result state
  const [result, setResult] = useState<MockAttemptResult | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'correct' | 'skipped'>('all');

  const answersRef = useRef(answers);
  const attemptIdRef = useRef(attemptId);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    attemptIdRef.current = attemptId;
  }, [attemptId]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch(`/api/mock-exam?slug=${encodeURIComponent(slug)}`);
        const json = (await res.json()) as ExamInitPayload;
        if (!active) return;
        if (!res.ok || !json.test) {
          setLoadError(json.error || 'Could not load this mock test.');
        } else {
          setExamData(json);
        }
      } catch {
        if (active) setLoadError('Network error loading mock test.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  const persistProgress = useCallback(
    async (explicitAnswers?: (number | null)[]) => {
      const id = attemptIdRef.current;
      if (!id) return;
      setSaveState('saving');
      try {
        const res = await fetch('/api/mock-exam', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            action: 'save',
            slug,
            attemptId: id,
            answers: explicitAnswers ?? answersRef.current,
          }),
        });
        if (!res.ok) {
          setSaveState('error');
          return;
        }
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    },
    [slug]
  );

  const handleSubmitExam = useCallback(
    async (isAuto = false) => {
      const id = attemptIdRef.current;
      if (!id || submitting) return;
      if (!isAuto) setConfirmSubmit(false);
      setSubmitting(true);
      try {
        const res = await fetch('/api/mock-exam', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            action: 'submit',
            slug,
            attemptId: id,
            answers: answersRef.current,
          }),
        });
        const json = (await res.json()) as { result?: MockAttemptResult; error?: string };
        if (res.ok && json.result) {
          setResult(json.result);
          setAttemptId(null);
          try {
            localStorage.setItem(`mm_last_attempt_${slug}`, json.result.attemptId);
          } catch {}
        } else {
          setFormError(json.error || 'Submission failed. Please try again.');
        }
      } catch {
        setFormError('Network error submitting test. Please retry.');
      } finally {
        setSubmitting(false);
      }
    },
    [slug, submitting]
  );

  // Countdown timer + periodic autosave
  useEffect(() => {
    if (!attemptId || !examData) return;

    const tick = () => {
      const approxServerNow = Date.now() + serverOffsetMs;
      const left = startedAt + examData.test.durationMs - approxServerNow;
      setRemainingMs(Math.max(0, left));
      if (left <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void handleSubmitExam(true);
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    const autoSaver = setInterval(() => {
      void persistProgress();
    }, 15000);

    return () => {
      clearInterval(timer);
      clearInterval(autoSaver);
    };
  }, [attemptId, examData, handleSubmitExam, persistProgress, serverOffsetMs, startedAt]);

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    if (!examData) return;
    setStarting(true);
    setFormError(null);
    try {
      const res = await fetch('/api/mock-exam', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          slug,
          name,
          phone,
          email,
          city,
          code,
        }),
      });
      const json = (await res.json()) as {
        attemptId?: string;
        startedAt?: number;
        durationMs?: number;
        serverNow?: number;
        answers?: (number | null)[];
        finished?: boolean;
        result?: MockAttemptResult;
        error?: string;
      };

      if (!res.ok) {
        setFormError(json.error || 'Could not start test.');
        return;
      }

      if (json.finished && json.result) {
        setResult(json.result);
        try {
          localStorage.setItem(`mm_last_attempt_${slug}`, json.result.attemptId);
        } catch {}
        return;
      }

      if (json.attemptId && json.startedAt) {
        autoSubmittedRef.current = false;
        setAttemptId(json.attemptId);
        setStartedAt(json.startedAt);
        setServerOffsetMs((json.serverNow ?? Date.now()) - Date.now());
        setAnswers(
          Array.isArray(json.answers)
            ? json.answers
            : Array(examData.questions.length).fill(null)
        );
        setCurrentIdx(0);
        setResult(null);
      }
    } catch {
      setFormError('Network error starting the test. Please check your connection.');
    } finally {
      setStarting(false);
    }
  }

  function selectOption(optionIdx: number) {
    const next = [...answers];
    next[currentIdx] = optionIdx;
    setAnswers(next);
    void persistProgress(next);
  }

  function clearResponse() {
    const next = [...answers];
    next[currentIdx] = null;
    setAnswers(next);
    void persistProgress(next);
  }

  function toggleMark() {
    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(currentIdx)) next.delete(currentIdx);
      else next.add(currentIdx);
      return next;
    });
  }

  const answeredCount = useMemo(
    () => answers.filter((a) => a !== null && a !== undefined).length,
    [answers]
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl rounded-3xl border border-white/70 bg-white/75 p-10 text-center shadow-lg backdrop-blur-xl">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#0D7A5F] border-t-transparent" />
        <p className="mt-4 text-sm font-medium text-[#486581]">Loading mock examination...</p>
      </div>
    );
  }

  if (loadError || !examData) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-amber-200 bg-amber-50/90 p-8 text-center">
        <h2 className="text-xl font-bold text-[#0B1F3A]">Mock Exam Setup Required</h2>
        <p className="mt-2 text-sm text-[#486581]">
          {loadError || 'This mock test is not available right now.'}
        </p>
        <Link
          href="/mock-tests"
          className="mt-5 inline-flex rounded-full bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white"
        >
          ← Back to Mock Tests
        </Link>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 1. SCORECARD & ANSWER REVIEW VIEW
  // ---------------------------------------------------------------------------
  if (result) {
    const accuracy =
      result.correct + result.wrong > 0
        ? Math.round((result.correct / (result.correct + result.wrong)) * 100)
        : 0;
    const maxMarks = Math.round(result.total * examData.test.plus * 100) / 100;

    const reviewRows = examData.questions
      .map((q, idx) => {
        const userAns = result.answers[idx];
        const correctAns = result.key ? result.key[idx] : null;
        const state =
          userAns === null || userAns === undefined
            ? 'skipped'
            : correctAns !== null && userAns === correctAns
              ? 'correct'
              : 'wrong';
        return { idx, q, userAns, correctAns, state };
      })
      .filter((row) => reviewFilter === 'all' || row.state === reviewFilter);

    return (
      <div className="space-y-8">
        <div className="rounded-3xl border border-white/80 bg-white/80 p-6 shadow-xl backdrop-blur-xl sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex rounded-full bg-[#EDF7F4] px-3 py-1 text-xs font-semibold text-[#095C47]">
                Official Scorecard · {examData.test.title}
              </span>
              <h2 className="mt-3 text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
                {result.name} ({result.city})
              </h2>
              <p className="mt-1 text-xs text-[#627D98]">
                Status: {result.status === 'auto' ? 'Auto-submitted at time limit' : 'Submitted'}{' '}
                {result.late ? '· Marked Late' : ''}
              </p>
            </div>
            <div className="rounded-2xl border border-[#BFE3D8] bg-[#EDF7F4] px-6 py-4 text-right">
              <p className="text-xs font-semibold tracking-wider text-[#095C47] uppercase">
                Total Score
              </p>
              <p className="mt-1 text-3xl font-extrabold text-[#0B1F3A]">
                {result.score}{' '}
                <span className="text-base font-semibold text-[#486581]">/ {maxMarks}</span>
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-xs font-semibold text-emerald-700">Correct</p>
              <p className="mt-1 text-2xl font-bold text-emerald-900">{result.correct}</p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
              <p className="text-xs font-semibold text-rose-700">Wrong</p>
              <p className="mt-1 text-2xl font-bold text-rose-900">{result.wrong}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-xs font-semibold text-slate-600">Skipped</p>
              <p className="mt-1 text-2xl font-bold text-[#0B1F3A]">{result.skipped}</p>
            </div>
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
              <p className="text-xs font-semibold text-sky-700">Accuracy · Time</p>
              <p className="mt-1 text-lg font-bold text-[#0B1F3A]">
                {accuracy}% · {formatDuration(result.timeTaken)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/mock-tests/${slug}/ranks?attemptId=${encodeURIComponent(result.attemptId)}`}
              className="rounded-full bg-[#0D7A5F] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#095C47]"
            >
              View Live Rank List →
            </Link>
            {result.canRetake ? (
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setAnswers([]);
                  setMarked(new Set());
                }}
                className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50"
              >
                Retake Mock Test
              </button>
            ) : null}
            <Link
              href="/mock-tests"
              className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#486581] hover:bg-slate-50"
            >
              All Mock Tests
            </Link>
          </div>
        </div>

        {result.key ? (
          <div className="rounded-3xl border border-white/80 bg-white/80 p-6 shadow-lg backdrop-blur-xl sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-[#0B1F3A]">
                Detailed Answer Key Review ({reviewRows.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {(['all', 'wrong', 'correct', 'skipped'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setReviewFilter(tab)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                      reviewFilter === tab
                        ? 'bg-[#0B1F3A] text-white'
                        : 'border border-slate-200 bg-white text-[#486581] hover:bg-slate-50'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-5">
              {reviewRows.map(({ idx, q, userAns, correctAns, state }) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold leading-relaxed text-[#0B1F3A]">
                      <span className="mr-2 font-bold text-[#0D7A5F]">Q{idx + 1}.</span>
                      {q.q}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                        state === 'correct'
                          ? 'bg-emerald-100 text-emerald-800'
                          : state === 'wrong'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {state}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.o.map((opt, oIdx) => {
                      const isCorrect = correctAns === oIdx;
                      const isUser = userAns === oIdx;
                      return (
                        <div
                          key={oIdx}
                          className={`rounded-xl border px-3.5 py-2 text-xs leading-relaxed ${
                            isCorrect
                              ? 'border-emerald-400 bg-emerald-50 font-semibold text-emerald-950'
                              : isUser
                                ? 'border-rose-300 bg-rose-50 text-rose-900'
                                : 'border-slate-200 bg-slate-50/50 text-[#486581]'
                          }`}
                        >
                          <span className="mr-2 font-bold">{LETTERS[oIdx]}.</span>
                          {opt}
                          {isCorrect ? ' ✓' : isUser ? ' ✗ (Your answer)' : ''}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 2. ACTIVE CBT EXAM INTERFACE
  // ---------------------------------------------------------------------------
  if (attemptId) {
    const q = examData.questions[currentIdx];
    const selectedOpt = answers[currentIdx];
    const isMarked = marked.has(currentIdx);
    const isUrgent = remainingMs < 5 * 60 * 1000;

    return (
      <div className="space-y-6">
        {/* Sticky CBT Top Bar */}
        <div className="sticky top-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/90 px-4 py-3 shadow-md backdrop-blur-xl sm:px-6">
          <div>
            <p className="text-sm font-bold text-[#0B1F3A]">{examData.test.title}</p>
            <p className="text-xs text-[#486581]">
              Answered: <strong className="text-[#0B1F3A]">{answeredCount}</strong> /{' '}
              {examData.questions.length} ·{' '}
              <span className="text-[#095C47]">
                {saveState === 'saving'
                  ? 'Saving...'
                  : saveState === 'error'
                    ? 'Offline backup'
                    : 'Auto-saved'}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`rounded-full px-4 py-1.5 font-mono text-sm font-bold ${
                isUrgent
                  ? 'border border-rose-300 bg-rose-50 text-rose-700'
                  : 'border border-slate-200 bg-slate-50 text-[#0B1F3A]'
              }`}
            >
              ⏱ {formatClock(remainingMs)}
            </div>
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              disabled={submitting}
              className="rounded-full bg-[#0D7A5F] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#095C47] disabled:opacity-60 sm:text-sm"
            >
              {submitting ? 'Submitting...' : 'Submit Test'}
            </button>
          </div>
        </div>

        {formError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {formError}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* Question Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-white/80 bg-white/85 p-6 shadow-lg backdrop-blur-xl sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <span className="rounded-full bg-[#EDF7F4] px-3 py-1 text-xs font-bold text-[#095C47]">
                  Question {currentIdx + 1} of {examData.questions.length}
                </span>
                <span className="text-xs font-medium text-[#627D98]">
                  +{examData.test.plus} / -{examData.test.minus} Marks
                </span>
              </div>

              <h2 className="mt-5 text-base font-semibold leading-relaxed text-[#0B1F3A] sm:text-lg">
                {q.q}
              </h2>

              <div className="mt-6 space-y-3">
                {q.o.map((opt, oIdx) => {
                  const active = selectedOpt === oIdx;
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => selectOption(oIdx)}
                      className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left text-sm transition-all ${
                        active
                          ? 'border-[#0D7A5F] bg-[#EDF7F4] font-semibold text-[#0B1F3A] shadow-xs'
                          : 'border-slate-200 bg-white text-[#243B53] hover:border-slate-300 hover:bg-slate-50/70'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          active
                            ? 'bg-[#0D7A5F] text-white'
                            : 'border border-slate-300 bg-slate-50 text-[#486581]'
                        }`}
                      >
                        {LETTERS[oIdx]}
                      </span>
                      <span className="pt-0.5 leading-relaxed">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={clearResponse}
                  disabled={selectedOpt === null || selectedOpt === undefined}
                  className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#486581] hover:bg-slate-50 disabled:opacity-40"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={toggleMark}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    isMarked
                      ? 'bg-amber-500 text-white'
                      : 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                >
                  {isMarked ? 'Marked ★' : 'Mark for Review'}
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  disabled={currentIdx === 0}
                  className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-40"
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIdx((i) => Math.min(examData.questions.length - 1, i + 1))
                  }
                  disabled={currentIdx === examData.questions.length - 1}
                  className="rounded-full bg-[#0B1F3A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#17355E] disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            </div>
          </div>

          {/* Question Palette */}
          <aside className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-lg backdrop-blur-xl">
            <h3 className="text-sm font-bold text-[#0B1F3A]">Question Palette</h3>
            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-[#486581]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-[#0D7A5F]" /> Answered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-amber-400" /> Review
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm border border-slate-300 bg-white" /> Unanswered
              </span>
            </div>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {examData.questions.map((_, idx) => {
                const isAns = answers[idx] !== null && answers[idx] !== undefined;
                const isRev = marked.has(idx);
                const isCur = idx === currentIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg text-xs font-bold transition-all ${
                      isRev
                        ? 'bg-amber-400 text-amber-950'
                        : isAns
                          ? 'bg-[#0D7A5F] text-white'
                          : 'border border-slate-200 bg-white text-[#486581] hover:bg-slate-50'
                    } ${isCur ? 'ring-2 ring-[#0B1F3A] ring-offset-1' : ''}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>

        {/* Submit Confirmation Modal */}
        {confirmSubmit ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-3xl border border-white/80 bg-white p-6 shadow-2xl">
              <h3 className="text-lg font-bold text-[#0B1F3A]">Submit Mock Test?</h3>
              <p className="mt-2 text-sm text-[#486581]">
                You have answered <strong>{answeredCount}</strong> out of{' '}
                <strong>{examData.questions.length}</strong> questions. Once submitted, your score
                and rank will be recorded.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(false)}
                  className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#486581]"
                >
                  Continue Test
                </button>
                <button
                  type="button"
                  onClick={() => void handleSubmitExam(false)}
                  disabled={submitting}
                  className="rounded-full bg-[#0D7A5F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#095C47]"
                >
                  {submitting ? 'Submitting...' : 'Confirm Submit'}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 3. LOBBY / REGISTRATION VIEW
  // ---------------------------------------------------------------------------
  return (
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="rounded-3xl border border-white/80 bg-white/80 p-6 shadow-lg backdrop-blur-xl sm:p-8">
        <span className="inline-flex rounded-full bg-[#EDF7F4] px-3 py-1 text-xs font-semibold text-[#095C47]">
          Our 1st Live Mock Test · {examData.test.section}
        </span>
        <h2 className="mt-3 text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
          {examData.test.title}
        </h2>
        <p className="mt-2 text-sm text-[#486581]">{examData.test.tagline}</p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
            <p className="text-[11px] font-semibold text-[#627D98] uppercase">Questions</p>
            <p className="mt-1 text-lg font-bold text-[#0B1F3A]">{examData.test.total} MCQs</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
            <p className="text-[11px] font-semibold text-[#627D98] uppercase">Duration</p>
            <p className="mt-1 text-lg font-bold text-[#0B1F3A]">
              {examData.test.durationMin} Mins
            </p>
          </div>
          <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-3.5 sm:col-span-1">
            <p className="text-[11px] font-semibold text-[#627D98] uppercase">Marking</p>
            <p className="mt-1 text-lg font-bold text-[#0B1F3A]">
              +{examData.test.plus} / -{examData.test.minus}
            </p>
          </div>
        </div>

        <ul className="mt-6 space-y-2 text-sm text-[#486581]">
          <li>• Answers auto-save automatically; if your connection drops, re-enter the same name and mobile number to resume.</li>
          <li>• Instant scorecard and detailed answer key review appear after submission.</li>
          <li>• Your first completed attempt counts toward the Live Merit Rank List.</li>
        </ul>

        {examData.test.note ? (
          <p className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-[#627D98]">
            {examData.test.note}
          </p>
        ) : null}

        <div className="mt-6">
          <Link
            href={`/mock-tests/${slug}/ranks`}
            className="inline-flex items-center gap-2 rounded-full border border-[#BFE3D8] bg-[#EDF7F4] px-5 py-2.5 text-sm font-semibold text-[#095C47] hover:bg-[#E0F2EC]"
          >
            View Live Rank List →
          </Link>
        </div>
      </div>

      <form
        onSubmit={handleStart}
        className="rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xl backdrop-blur-xl sm:p-8"
      >
        <h3 className="text-xl font-bold text-[#0B1F3A]">Enter Student Details</h3>
        <p className="mt-1 text-xs text-[#627D98]">
          {examData.open
            ? 'Fill in your details to start or resume your mock test.'
            : 'This test is currently closed by the administrator.'}
        </p>

        {formError ? (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
            {formError}
          </div>
        ) : null}

        <div className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#243B53]">Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Priya Sharma"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              10-Digit Mobile Number *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98XXXXXXXX"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">City *</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., Lucknow"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#243B53]">
              Email (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@example.com"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
            />
          </div>

          {examData.needsCode ? (
            <div>
              <label className="block text-xs font-semibold text-[#243B53]">Access Code *</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter test access code"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
              />
            </div>
          ) : null}

          <button
            type="submit"
            disabled={!examData.open || starting}
            className="w-full rounded-full bg-[#0D7A5F] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#095C47] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {starting ? 'Starting Test...' : examData.open ? 'Start Mock Test →' : 'Test Closed'}
          </button>
        </div>
      </form>
    </div>
  );
}
