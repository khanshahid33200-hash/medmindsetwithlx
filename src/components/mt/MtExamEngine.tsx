'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface MtTestInfo {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  subject: string | null;
  description: string | null;
  instructions: string | null;
  duration_min: number;
  marks_correct: number;
  marks_negative: number;
  price_paise: number;
  payment_url?: string | null;
  status: 'draft' | 'published' | 'closed';
  starts_at: string | null;
  ends_at: string | null;
  answers_release: 'after_submit' | 'after_window';
  practice_after_close: boolean;
  light_deterrents: boolean;
  question_count: number;
}

interface MtAccessInfo {
  owned: boolean;
  price_paise: number;
  status: string;
  active_attempt_id: string | null;
  expires_at: string | null;
  server_time: string;
  attempts_count: number;
}

interface PaperQuestion {
  id: string;
  subject: string | null;
  body: string;
  image_url: string | null;
  options: Array<{ id: 'a' | 'b' | 'c' | 'd'; text: string }>;
  status: string;
}

interface ResponseEntry {
  o?: 'a' | 'b' | 'c' | 'd' | null;
  r?: boolean;
  t: number;
}

type ResponsesMap = Record<string, ResponseEntry>;

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem('mt_device_id');
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    localStorage.setItem('mt_device_id', generated);
    return generated;
  } catch {
    return `dev-${Date.now()}`;
  }
}

function formatTimer(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export function MtExamEngine({ slug }: { slug: string }) {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [test, setTest] = useState<MtTestInfo | null>(null);
  const [access, setAccess] = useState<MtAccessInfo | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Lobby state
  const [agreed, setAgreed] = useState(false);
  const [starting, setStarting] = useState(false);
  const [deviceMismatch, setDeviceMismatch] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [paymentStatusMsg, setPaymentStatusMsg] = useState<string | null>(null);

  // Active exam state
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [paper, setPaper] = useState<PaperQuestion[]>([]);
  const [responses, setResponses] = useState<ResponsesMap>({});
  const [visited, setVisited] = useState<Set<number>>(new Set([0]));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [expiresAtMs, setExpiresAtMs] = useState(0);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [remainingMs, setRemainingMs] = useState(0);
  const [saveBadge, setSaveBadge] = useState<'Saved' | 'Saving...' | 'Offline, retrying'>('Saved');
  const [paletteOpenMobile, setPaletteOpenMobile] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [timeUpNotice, setTimeUpNotice] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  // Refs for sync engine
  const dirtyIdsRef = useRef<Set<string>>(new Set());
  const responsesRef = useRef<ResponsesMap>({});
  const currentIndexRef = useRef(0);
  const seqRef = useRef(0);
  const lastSyncMsRef = useRef(0);
  const tabHiddenCountRef = useRef(0);
  const retryDelayRef = useRef(5000);
  const autoSubmittedRef = useRef(false);
  const attemptIdRef = useRef<string | null>(null);
  const syncDirtyRef = useRef<((keepalive?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    responsesRef.current = responses;
  }, [responses]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    attemptIdRef.current = attemptId;
  }, [attemptId]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const testRes = await fetch(`/api/mt/tests/${encodeURIComponent(slug)}`);
        const testJson = (await testRes.json()) as {
          test?: MtTestInfo;
          error?: { message: string };
        };
        if (!active) return;
        if (!testRes.ok || !testJson.test) {
          setLoadError(testJson.error?.message || 'Mock test not found.');
          setLoading(false);
          return;
        }
        setTest(testJson.test);

        const accRes = await fetch(`/api/mt/tests/${testJson.test.id}/access`);
        if (!active) return;
        if (accRes.status === 401) {
          setNeedsLogin(true);
          setLoading(false);
          return;
        }
        const accJson = (await accRes.json()) as MtAccessInfo & {
          error?: { message: string };
        };
        if (!accRes.ok) {
          setLoadError(accJson.error?.message || 'Could not verify test access.');
        } else {
          setAccess(accJson);
        }
      } catch {
        if (active) setLoadError('Network error loading mock test.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [slug]);

  const writeLocalBackup = useCallback((aid: string, resp: ResponsesMap, idx: number) => {
    try {
      localStorage.setItem(
        `mt_backup_${aid}`,
        JSON.stringify({ responses: resp, current_index: idx, savedAt: Date.now() })
      );
    } catch {}
  }, []);

  const syncDirty = useCallback(
    async (keepalive = false) => {
      const aid = attemptIdRef.current;
      if (!aid || dirtyIdsRef.current.size === 0) return;

      const delta: ResponsesMap = {};
      for (const qid of dirtyIdsRef.current) {
        if (responsesRef.current[qid]) {
          delta[qid] = responsesRef.current[qid];
        }
      }
      if (Object.keys(delta).length === 0) return;

      const sentKeys = Object.keys(delta);
      seqRef.current += 1;
      setSaveBadge('Saving...');

      try {
        const res = await fetch(`/api/mt/attempts/${aid}/responses`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          keepalive,
          body: JSON.stringify({
            seq: seqRef.current,
            device_id: getOrCreateDeviceId(),
            delta,
            current_index: currentIndexRef.current,
            tab_hidden_count: tabHiddenCountRef.current,
          }),
        });

        if (res.status === 429) {
          const retryAfter = Number(res.headers.get('Retry-After') || '5') * 1000;
          setSaveBadge('Offline, retrying');
          setTimeout(() => void syncDirtyRef.current?.(false), retryAfter + Math.random() * 1000);
          return;
        }

        if (!res.ok) {
          setSaveBadge('Offline, retrying');
          return;
        }

        const json = (await res.json()) as { server_time: string; expires_at: string };
        for (const k of sentKeys) {
          // Only clear if not modified again while in flight
          if (responsesRef.current[k]?.t === delta[k]?.t) {
            dirtyIdsRef.current.delete(k);
          }
        }
        lastSyncMsRef.current = Date.now();
        retryDelayRef.current = 5000;
        setServerOffsetMs(new Date(json.server_time).getTime() - Date.now());
        setSaveBadge('Saved');
      } catch {
        setSaveBadge('Offline, retrying');
      }
    },
    []
  );

  useEffect(() => {
    syncDirtyRef.current = syncDirty;
  }, [syncDirty]);

  const handleSubmit = useCallback(
    async (isAuto = false) => {
      const aid = attemptIdRef.current;
      if (!aid || submitting) return;
      setConfirmSubmit(false);
      setSubmitting(true);
      if (isAuto) setTimeUpNotice(true);

      const delta: ResponsesMap = {};
      for (const qid of dirtyIdsRef.current) {
        if (responsesRef.current[qid]) delta[qid] = responsesRef.current[qid];
      }

      try {
        const res = await fetch(`/api/mt/attempts/${aid}/submit`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            device_id: getOrCreateDeviceId(),
            delta,
            tab_hidden_count: tabHiddenCountRef.current,
          }),
        });
        if (res.ok) {
          try {
            localStorage.removeItem(`mt_backup_${aid}`);
          } catch {}
          router.push(`/mock-tests/exam/${encodeURIComponent(slug)}/result/${aid}`);
        } else {
          setSubmitting(false);
          setLoadError('Could not submit right now. Please click Submit again.');
        }
      } catch {
        setSubmitting(false);
        setLoadError('Network error submitting. Please retry.');
      }
    },
    [router, slug, submitting]
  );

  // Timer, periodic sync (20s), backoff retry, visibilitychange, pagehide, beforeunload
  useEffect(() => {
    if (!attemptId || !expiresAtMs) return;

    let warned10 = false;
    let warned1 = false;

    const timerId = setInterval(() => {
      const left = expiresAtMs - (Date.now() + serverOffsetMs);
      setRemainingMs(Math.max(0, left));

      if (!warned10 && left <= 10 * 60 * 1000 && left > 60 * 1000) {
        warned10 = true;
        setAnnouncement('10 minutes remaining in this mock test.');
      }
      if (!warned1 && left <= 60 * 1000 && left > 0) {
        warned1 = true;
        setAnnouncement('1 minute remaining in this mock test.');
      }

      if (left <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void handleSubmit(true);
      }
    }, 1000);

    const syncIntervalId = setInterval(() => {
      if (dirtyIdsRef.current.size > 0 && Date.now() - lastSyncMsRef.current >= 20000) {
        void syncDirty(false);
      }
    }, 5000);

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        tabHiddenCountRef.current += 1;
        void syncDirty(true);
      }
    };

    const onPageHide = () => {
      void syncDirty(true);
    };

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'Closing this tab does not pause the exam timer.';
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      clearInterval(timerId);
      clearInterval(syncIntervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [attemptId, expiresAtMs, handleSubmit, serverOffsetMs, syncDirty]);

  // Preload next question image (Section 14)
  useEffect(() => {
    if (!paper.length) return;
    const nextQ = paper[currentIndex + 1];
    if (nextQ?.image_url) {
      const img = new Image();
      img.src = nextQ.image_url;
    }
  }, [currentIndex, paper]);

  // Keyboard shortcuts (1-4 or A-D, ArrowLeft/ArrowRight, M)
  useEffect(() => {
    if (!attemptId || !paper.length) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'arrowright') {
        setCurrentIndex((i) => Math.min(paper.length - 1, i + 1));
      } else if (key === 'arrowleft') {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (key === 'm') {
        const q = paper[currentIndex];
        if (q) {
          const prev = responsesRef.current[q.id];
          const nextEntry: ResponseEntry = { o: prev?.o ?? null, r: !prev?.r, t: Date.now() };
          const nextMap = { ...responsesRef.current, [q.id]: nextEntry };
          setResponses(nextMap);
          dirtyIdsRef.current.add(q.id);
          writeLocalBackup(attemptId, nextMap, currentIndex);
        }
      } else if (['1', '2', '3', '4', 'a', 'b', 'c', 'd'].includes(key)) {
        const map: Record<string, 'a' | 'b' | 'c' | 'd'> = {
          '1': 'a',
          '2': 'b',
          '3': 'c',
          '4': 'd',
          a: 'a',
          b: 'b',
          c: 'c',
          d: 'd',
        };
        const q = paper[currentIndex];
        if (q) {
          const prev = responsesRef.current[q.id];
          const nextEntry: ResponseEntry = { o: map[key], r: prev?.r ?? false, t: Date.now() };
          const nextMap = { ...responsesRef.current, [q.id]: nextEntry };
          setResponses(nextMap);
          dirtyIdsRef.current.add(q.id);
          writeLocalBackup(attemptId, nextMap, currentIndex);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [attemptId, currentIndex, paper, writeLocalBackup]);

  const recheckPaymentAccess = useCallback(async () => {
    if (!test) return;
    setCheckingPayment(true);
    setPaymentStatusMsg(null);
    try {
      const accRes = await fetch(`/api/mt/tests/${test.id}/access`);
      if (accRes.ok) {
        const accJson = (await accRes.json()) as MtAccessInfo;
        setAccess(accJson);
        if (accJson.owned) {
          setPaymentStatusMsg('Payment verified! You can now start your mock test.');
        } else {
          setPaymentStatusMsg(
            'Payment not confirmed yet. If you just paid, wait a few seconds and click Check Access again.'
          );
        }
      }
    } finally {
      setCheckingPayment(false);
    }
  }, [test]);

  useEffect(() => {
    if (!test || !access || access.owned || test.price_paise <= 0) return;
    const onFocus = () => {
      void recheckPaymentAccess();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [access, recheckPaymentAccess, test]);

  const startOrResume = async (takeover = false) => {
    if (!test) return;
    setStarting(true);
    setLoadError(null);
    setDeviceMismatch(false);

    try {
      const startRes = await fetch('/api/mt/attempts/start', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          test_id: test.id,
          device_id: getOrCreateDeviceId(),
          takeover,
        }),
      });

      const startJson = (await startRes.json()) as {
        attempt_id?: string;
        server_time?: string;
        expires_at?: string;
        current_index?: number;
        responses?: ResponsesMap;
        error?: { code: string; message: string };
      };

      if (startRes.status === 409 && startJson.error?.code === 'DEVICE_MISMATCH') {
        setDeviceMismatch(true);
        setStarting(false);
        return;
      }

      if (!startRes.ok || !startJson.attempt_id || !startJson.expires_at) {
        setLoadError(startJson.error?.message || 'Could not start exam.');
        setStarting(false);
        return;
      }

      const paperRes = await fetch(`/api/mt/attempts/${startJson.attempt_id}/paper`);
      const paperJson = (await paperRes.json()) as {
        questions?: PaperQuestion[];
        error?: { message: string };
      };

      if (!paperRes.ok || !paperJson.questions) {
        setLoadError(paperJson.error?.message || 'Could not load question paper.');
        setStarting(false);
        return;
      }

      // Merge server checkpoint with local backup by larger `t`
      const mergedResponses: ResponsesMap = { ...(startJson.responses ?? {}) };
      try {
        const rawBackup = localStorage.getItem(`mt_backup_${startJson.attempt_id}`);
        if (rawBackup) {
          const parsed = JSON.parse(rawBackup) as { responses?: ResponsesMap };
          if (parsed.responses) {
            for (const [qid, localEntry] of Object.entries(parsed.responses)) {
              const srv = mergedResponses[qid];
              if (!srv || (localEntry?.t ?? 0) > (srv.t ?? 0)) {
                mergedResponses[qid] = localEntry;
                dirtyIdsRef.current.add(qid);
              }
            }
          }
        }
      } catch {}

      const offset =
        new Date(startJson.server_time || new Date().toISOString()).getTime() - Date.now();
      const expMs = new Date(startJson.expires_at).getTime();

      setServerOffsetMs(offset);
      setExpiresAtMs(expMs);
      setRemainingMs(Math.max(0, expMs - (Date.now() + offset)));
      setPaper(paperJson.questions);
      setResponses(mergedResponses);
      setCurrentIndex(
        Math.min(paperJson.questions.length - 1, Math.max(0, startJson.current_index ?? 0))
      );
      setAttemptId(startJson.attempt_id);
      lastSyncMsRef.current = Date.now();
    } catch {
      setLoadError('Network error starting mock test.');
    } finally {
      setStarting(false);
    }
  }

  const updateAnswer = useCallback(
    (qid: string, opt: 'a' | 'b' | 'c' | 'd' | null, toggleReview = false) => {
      const prev = responsesRef.current[qid];
      const nextEntry: ResponseEntry = {
        o: opt === undefined ? (prev?.o ?? null) : opt,
        r: toggleReview ? !prev?.r : (prev?.r ?? false),
        t: Date.now(),
      };
      const nextMap = { ...responsesRef.current, [qid]: nextEntry };
      setResponses(nextMap);
      dirtyIdsRef.current.add(qid);
      if (attemptIdRef.current) writeLocalBackup(attemptIdRef.current, nextMap, currentIndexRef.current);
    },
    [writeLocalBackup]
  );

  const navigateTo = useCallback(
    (nextIdx: number) => {
      setCurrentIndex(nextIdx);
      setVisited((prev) => new Set(prev).add(nextIdx));
      if (dirtyIdsRef.current.size > 0 && Date.now() - lastSyncMsRef.current >= 10000) {
        setTimeout(() => void syncDirtyRef.current?.(false), 1500);
      }
    },
    []
  );

  const counts = useMemo(() => {
    let answered = 0;
    let marked = 0;
    for (const q of paper) {
      const r = responses[q.id];
      if (r?.o) answered++;
      if (r?.r) marked++;
    }
    return { answered, marked, unanswered: paper.length - answered };
  }, [paper, responses]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#0D7A5F] border-t-transparent" />
        <p className="mt-3 text-sm text-[#486581]">Loading mock test...</p>
      </div>
    );
  }

  if (needsLogin) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h2 className="text-xl font-bold text-[#0B1F3A]">Sign in Required</h2>
        <p className="mt-2 text-sm text-[#486581]">
          Please sign in with Google to start this mock test, save your answers, and record your
          official rank.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(`/mock-tests/exam/${slug}`)}`}
          className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-[#0D7A5F] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#095C47]"
        >
          Continue with Google →
        </Link>
      </div>
    );
  }

  if (loadError || !test) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-rose-50 p-7 text-center">
        <p className="text-sm font-semibold text-rose-900">{loadError || 'Test unavailable.'}</p>
        <Link
          href="/mock-tests"
          className="mt-4 inline-flex rounded-full bg-[#0B1F3A] px-5 py-2 text-xs font-semibold text-white"
        >
          ← Back to Mock Tests
        </Link>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // ACTIVE EXAM SCREEN (Mobile-first 360px+)
  // ---------------------------------------------------------------------------
  if (attemptId && paper.length > 0) {
    const q = paper[currentIndex];
    const resp = responses[q.id];
    const isRed = remainingMs <= 60 * 1000;
    const isAmber = !isRed && remainingMs <= 10 * 60 * 1000;

    return (
      <div className="space-y-4 pb-24 lg:pb-8">
        <div className="sr-only" aria-live="polite">
          {announcement}
        </div>

        {/* Sticky Top Bar */}
        <div className="sticky top-16 z-20 flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white/95 px-3 py-2.5 shadow-sm backdrop-blur-md sm:px-5">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-bold text-[#0B1F3A] sm:text-base">{test.title}</h1>
            <p className="text-[11px] text-[#627D98]">
              Q {currentIndex + 1}/{paper.length} · <span className="font-semibold">{saveBadge}</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 font-mono text-xs font-bold sm:text-sm ${
                isRed
                  ? 'bg-rose-100 text-rose-800'
                  : isAmber
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-slate-100 text-[#0B1F3A]'
              }`}
            >
              {formatTimer(remainingMs)}
            </span>

            <button
              type="button"
              onClick={() => setPaletteOpenMobile((p) => !p)}
              className="min-h-[38px] rounded-full border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0B1F3A] lg:hidden"
            >
              Palette
            </button>

            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="min-h-[38px] rounded-full bg-[#0D7A5F] px-3.5 text-xs font-semibold text-white hover:bg-[#095C47]"
            >
              Submit
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          {/* Question Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-[#0D7A5F]">
                Question {currentIndex + 1}
                {q.subject ? ` · ${q.subject}` : ''}
              </span>
              <span className="text-xs text-[#627D98]">
                +{test.marks_correct} / -{test.marks_negative}
              </span>
            </div>

            <div
              className={`relative mt-4 ${test.light_deterrents ? 'select-none' : ''}`}
              onContextMenu={test.light_deterrents ? (e) => e.preventDefault() : undefined}
            >
              <p className="text-base leading-relaxed font-medium text-[#0B1F3A]">{q.body}</p>
              {q.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={q.image_url}
                  alt={`Question ${currentIndex + 1} diagram`}
                  loading="lazy"
                  className="mt-4 max-h-72 rounded-xl border border-slate-200 object-contain"
                />
              ) : null}
            </div>

            <div className="mt-5 space-y-3" role="radiogroup" aria-label={`Question ${currentIndex + 1} options`}>
              {q.options.map((opt) => {
                const selected = resp?.o === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition-colors ${
                      selected
                        ? 'border-[#0D7A5F] bg-[#EDF7F4] font-semibold text-[#0B1F3A]'
                        : 'border-slate-200 bg-white text-[#243B53] hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      checked={selected}
                      onChange={() => updateAnswer(q.id, opt.id)}
                      className="mt-0.5 h-4 w-4 accent-[#0D7A5F]"
                    />
                    <span className="font-bold uppercase text-[#0B1F3A]">{opt.id}.</span>
                    <span className="flex-1 leading-relaxed">{opt.text}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Desktop Right Palette */}
          <aside className="hidden rounded-2xl border border-slate-200 bg-white p-5 lg:block">
            <h2 className="text-sm font-bold text-[#0B1F3A]">Question Palette</h2>
            <p className="mt-1 text-xs text-[#627D98]">
              Answered: {counts.answered} · Review: {counts.marked} · Left: {counts.unanswered}
            </p>
            <div className="mt-4 grid grid-cols-5 gap-2">
              {paper.map((item, idx) => {
                const r = responses[item.id];
                const isAns = Boolean(r?.o);
                const isRev = Boolean(r?.r);
                const isVis = visited.has(idx);
                let style = 'border-slate-300 bg-slate-100 text-slate-700';
                let cue = '';
                if (isAns && isRev) {
                  style = 'border-amber-400 bg-amber-100 text-amber-950';
                  cue = '✓⚑';
                } else if (isRev) {
                  style = 'border-purple-300 bg-purple-100 text-purple-900';
                  cue = '⚑';
                } else if (isAns) {
                  style = 'border-emerald-400 bg-emerald-100 text-emerald-900';
                  cue = '✓';
                } else if (isVis) {
                  style = 'border-rose-300 bg-rose-100 text-rose-900';
                }
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(idx)}
                    className={`min-h-[40px] rounded-lg border text-xs font-bold ${style} ${
                      idx === currentIndex ? 'ring-2 ring-[#0B1F3A]' : ''
                    }`}
                  >
                    {idx + 1}
                    {cue ? <span className="ml-0.5 text-[10px]">{cue}</span> : null}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="mt-6 min-h-[44px] w-full rounded-full bg-[#0D7A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#095C47]"
            >
              Submit Test
            </button>
          </aside>
        </div>

        {/* Sticky Bottom Bar */}
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur-md lg:static lg:rounded-2xl lg:border">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => navigateTo(Math.max(0, currentIndex - 1))}
                className="min-h-[44px] rounded-full border border-slate-300 bg-white px-4 text-xs font-semibold text-[#0B1F3A] disabled:opacity-40"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={() => updateAnswer(q.id, resp?.o ?? null, true)}
                className="min-h-[44px] rounded-full border border-purple-300 bg-purple-50 px-3.5 text-xs font-semibold text-purple-900"
              >
                {resp?.r ? 'Unmark ⚑' : 'Review ⚑'}
              </button>
              <button
                type="button"
                disabled={!resp?.o}
                onClick={() => updateAnswer(q.id, null)}
                className="min-h-[44px] rounded-full border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#486581] disabled:opacity-40"
              >
                Clear
              </button>
            </div>

            <button
              type="button"
              disabled={currentIndex === paper.length - 1}
              onClick={() => navigateTo(Math.min(paper.length - 1, currentIndex + 1))}
              className="min-h-[44px] rounded-full bg-[#0B1F3A] px-5 text-xs font-semibold text-white disabled:opacity-40"
            >
              Save & Next →
            </button>
          </div>
        </div>

        {/* Mobile Palette Sheet */}
        {paletteOpenMobile ? (
          <div className="fixed inset-0 z-40 flex items-end bg-slate-900/40 lg:hidden">
            <div className="max-h-[75vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0B1F3A]">Question Palette</h2>
                <button
                  type="button"
                  onClick={() => setPaletteOpenMobile(false)}
                  className="rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
              <div className="mt-4 grid grid-cols-5 gap-2">
                {paper.map((item, idx) => {
                  const r = responses[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        navigateTo(idx);
                        setPaletteOpenMobile(false);
                      }}
                      className={`min-h-[42px] rounded-lg border text-xs font-bold ${
                        r?.o
                          ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                          : r?.r
                            ? 'border-purple-300 bg-purple-100 text-purple-900'
                            : 'border-slate-300 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* Submit Confirm / Time Up */}
        {confirmSubmit || timeUpNotice ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="text-lg font-bold text-[#0B1F3A]">
                {timeUpNotice ? 'Time is up, submitting...' : 'Submit Mock Test?'}
              </h2>
              <p className="mt-2 text-sm text-[#486581]">
                Answered: <strong>{counts.answered}</strong> · Not answered:{' '}
                <strong>{counts.unanswered}</strong> · Marked for review:{' '}
                <strong>{counts.marked}</strong>
              </p>
              {!timeUpNotice ? (
                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmSubmit(false)}
                    className="min-h-[44px] rounded-full border border-slate-300 px-4 text-sm font-semibold text-[#486581]"
                  >
                    Back to Exam
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSubmit(false)}
                    className="min-h-[44px] rounded-full bg-[#0D7A5F] px-5 text-sm font-semibold text-white"
                  >
                    {submitting ? 'Submitting...' : 'Confirm Submit'}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // INSTRUCTIONS / START / RESUME SCREEN
  // ---------------------------------------------------------------------------
  const activeAttemptId = access?.active_attempt_id;
  const isPaidLocked = test.price_paise > 0 && !access?.owned;

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-[#EDF7F4] px-3 py-1 text-xs font-bold text-[#095C47]">
          {test.price_paise === 0 ? 'Free Pilot Test' : `₹${(test.price_paise / 100).toFixed(0)}`}
        </span>
        <Link
          href={`/mock-tests/exam/${slug}/leaderboard`}
          className="text-xs font-semibold text-[#0D7A5F] hover:underline"
        >
          View Leaderboard →
        </Link>
      </div>

      <h1 className="mt-3 text-2xl font-bold text-[#0B1F3A] sm:text-3xl">{test.title}</h1>
      {test.description ? (
        <p className="mt-2 text-sm text-[#486581]">{test.description}</p>
      ) : null}

      <div className="mt-5 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-[11px] font-semibold text-[#627D98] uppercase">Questions</p>
          <p className="mt-1 text-base font-bold text-[#0B1F3A]">{test.question_count}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-[11px] font-semibold text-[#627D98] uppercase">Duration</p>
          <p className="mt-1 text-base font-bold text-[#0B1F3A]">{test.duration_min} min</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-[11px] font-semibold text-[#627D98] uppercase">Marking</p>
          <p className="mt-1 text-base font-bold text-[#0B1F3A]">
            +{test.marks_correct} / -{test.marks_negative}
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-[#243B53]">
        <p className="font-bold text-[#0B1F3A]">Exam Rules & Instructions</p>
        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed sm:text-sm">
          <li>• Your first attempt started inside the test window counts for the official rank.</li>
          <li>• Closing the tab does not pause the server timer; answers sync automatically.</li>
          <li>• Abandoning an active first attempt scores whatever was saved on the server.</li>
          <li>• Subsequent attempts are unlimited for practice and do not change your official rank.</li>
        </ul>
      </div>

      {deviceMismatch ? (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-900">
            This attempt is currently open on another device or browser.
          </p>
          <button
            type="button"
            onClick={() => void startOrResume(true)}
            className="mt-3 min-h-[44px] rounded-full bg-[#0B1F3A] px-5 text-xs font-semibold text-white"
          >
            Continue here (invalidate old device)
          </button>
        </div>
      ) : null}

      {isPaidLocked ? (
        <div className="mt-6 space-y-4 rounded-2xl border border-amber-200 bg-amber-50/90 p-5">
          <div>
            <p className="text-sm font-bold text-[#0B1F3A]">
              Unlock {test.title} — ₹{(test.price_paise / 100).toFixed(0)}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#486581]">
              Pay securely via Cashfree UPI / Cards / NetBanking. Please enter your{' '}
              <strong>Google Sign-In email</strong> (or registered mobile number) on the Cashfree
              form so your test unlocks automatically after payment.
            </p>
          </div>

          {paymentStatusMsg ? (
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-[#0B1F3A]">
              {paymentStatusMsg}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <a
              href={test.payment_url || 'https://payments.cashfree.com/forms?code=MEDMINDSETWITHLX'}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#0D7A5F] px-6 text-sm font-semibold text-white hover:bg-[#095C47]"
            >
              Pay ₹{(test.price_paise / 100).toFixed(0)} via Cashfree →
            </a>
            <button
              type="button"
              disabled={checkingPayment}
              onClick={() => void recheckPaymentAccess()}
              className="min-h-[44px] rounded-full border border-slate-300 bg-white px-5 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-60"
            >
              {checkingPayment ? 'Checking...' : "I've Paid — Verify & Start"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {!activeAttemptId ? (
            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#243B53] sm:text-sm">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0D7A5F]"
              />
              <span>I have read and agree to the examination instructions above.</span>
            </label>
          ) : null}

          <button
            type="button"
            disabled={starting || (!activeAttemptId && !agreed)}
            onClick={() => void startOrResume(false)}
            className="min-h-[48px] w-full rounded-full bg-[#0D7A5F] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#095C47] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {starting
              ? 'Loading exam...'
              : activeAttemptId
                ? 'Resume Active Attempt →'
                : 'Start Mock Test →'}
          </button>
        </div>
      )}
    </div>
  );
}
