'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  deleteExamCheckpointIdb,
  loadExamCheckpointIdb,
  saveExamCheckpointIdb,
} from '@/lib/mt/exam-idb';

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
  student_label?: string;
  student_name?: string;
  student_city?: string;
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

function splitTimer(ms: number): { hh: string; mm: string; ss: string } {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return {
    hh: String(h).padStart(2, '0'),
    mm: String(m).padStart(2, '0'),
    ss: String(s).padStart(2, '0'),
  };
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
  const [studentName, setStudentName] = useState('');
  const [studentCity, setStudentCity] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);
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
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [timeUpNotice, setTimeUpNotice] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [privacyShield, setPrivacyShield] = useState(false);

  // Refs for sync engine
  const dirtyIdsRef = useRef<Set<string>>(new Set());
  const responsesRef = useRef<ResponsesMap>({});
  const currentIndexRef = useRef(0);
  const seqRef = useRef(0);
  const lastSyncMsRef = useRef(0);
  const tabHiddenCountRef = useRef(0);
  const retryDelayRef = useRef(5000);
  const autoSubmittedRef = useRef(false);
  const autoResumedRef = useRef(false);
  const attemptIdRef = useRef<string | null>(null);
  const syncDirtyRef = useRef<((keepalive?: boolean) => Promise<void>) | null>(null);
  const startOrResumeRef = useRef<(() => Promise<void>) | null>(null);
  const backupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
          if (accJson.student_name) setStudentName(accJson.student_name);
          if (accJson.student_city) setStudentCity(accJson.student_city);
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
    if (backupTimerRef.current) clearTimeout(backupTimerRef.current);
    backupTimerRef.current = setTimeout(() => {
      const deviceId = getOrCreateDeviceId();
      void saveExamCheckpointIdb({
        attempt_id: aid,
        device_id: deviceId,
        responses: resp,
        current_index: idx,
        savedAt: Date.now(),
      });
      try {
        localStorage.setItem(
          `mt_backup_${aid}`,
          JSON.stringify({ responses: resp, current_index: idx, savedAt: Date.now() })
        );
      } catch {}
    }, 800);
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
      setSubmitError(null);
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
          if (backupTimerRef.current) clearTimeout(backupTimerRef.current);
          void deleteExamCheckpointIdb(aid);
          try {
            localStorage.removeItem(`mt_backup_${aid}`);
          } catch {}
          setConfirmSubmit(false);
          router.push(`/mock-tests/exam/${encodeURIComponent(slug)}/result/${aid}`);
        } else {
          let errMsg = 'Could not submit right now. Please click Confirm Submit again.';
          try {
            const errJson = (await res.json()) as { error?: { message?: string } };
            if (errJson.error?.message) errMsg = errJson.error.message;
          } catch {}
          setSubmitting(false);
          setTimeUpNotice(false);
          setConfirmSubmit(true);
          setSubmitError(errMsg);
        }
      } catch {
        setSubmitting(false);
        setTimeUpNotice(false);
        setConfirmSubmit(true);
        setSubmitError('Network error while submitting. Please check connection and retry.');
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
      if (dirtyIdsRef.current.size > 0 && Date.now() - lastSyncMsRef.current >= 30000) {
        void syncDirty(false);
      }
    }, 10000);

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        tabHiddenCountRef.current += 1;
        if (test?.light_deterrents) setPrivacyShield(true);
        void syncDirty(true);
      }
    };

    const onBlur = () => {
      if (test?.light_deterrents) setPrivacyShield(true);
    };

    const onCopyCut = (e: ClipboardEvent) => {
      if (test?.light_deterrents) e.preventDefault();
    };

    const onDeterrentKeys = (e: KeyboardEvent) => {
      if (!test?.light_deterrents) return;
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

    const onPageHide = () => {
      void syncDirty(true);
    };

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'Closing this tab does not pause the exam timer.';
    };

    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('copy', onCopyCut);
    document.addEventListener('cut', onCopyCut);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onDeterrentKeys);
    window.addEventListener('keyup', onDeterrentKeys);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      clearInterval(timerId);
      clearInterval(syncIntervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('copy', onCopyCut);
      document.removeEventListener('cut', onCopyCut);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onDeterrentKeys);
      window.removeEventListener('keyup', onDeterrentKeys);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [attemptId, expiresAtMs, handleSubmit, serverOffsetMs, syncDirty, test?.light_deterrents]);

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
    setProfileError(null);

    if (!access?.active_attempt_id && !takeover) {
      const cleanName = studentName.trim();
      const cleanCity = studentCity.trim();
      if (cleanName.length < 2 || cleanCity.length < 2) {
        setProfileError('Please enter your Full Name and City before starting the test.');
        return;
      }
      try {
        await fetch('/api/mt/student/profile', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            full_name: cleanName,
            city: cleanCity,
          }),
        });
      } catch {
        // Proceed with start even if profile update fails transiently
      }
    }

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

      // Merge server checkpoint with IndexedDB (primary) / localStorage (fallback) by larger `t`
      const mergedResponses: ResponsesMap = { ...(startJson.responses ?? {}) };
      let restoredIndex = startJson.current_index ?? 0;
      const currentDeviceId = getOrCreateDeviceId();
      try {
        const idbCheckpoint = await loadExamCheckpointIdb(startJson.attempt_id);
        if (idbCheckpoint && idbCheckpoint.device_id === currentDeviceId) {
          for (const [qid, localEntry] of Object.entries(idbCheckpoint.responses ?? {})) {
            const srv = mergedResponses[qid];
            if (!srv || (localEntry?.t ?? 0) > (srv.t ?? 0)) {
              mergedResponses[qid] = localEntry;
              dirtyIdsRef.current.add(qid);
            }
          }
          if (typeof idbCheckpoint.current_index === 'number') {
            restoredIndex = idbCheckpoint.current_index;
          }
        } else {
          const rawBackup = localStorage.getItem(`mt_backup_${startJson.attempt_id}`);
          if (rawBackup) {
            const parsed = JSON.parse(rawBackup) as {
              responses?: ResponsesMap;
              current_index?: number;
            };
            if (parsed.responses) {
              for (const [qid, localEntry] of Object.entries(parsed.responses)) {
                const srv = mergedResponses[qid];
                if (!srv || (localEntry?.t ?? 0) > (srv.t ?? 0)) {
                  mergedResponses[qid] = localEntry;
                  dirtyIdsRef.current.add(qid);
                }
              }
            }
            if (typeof parsed.current_index === 'number') {
              restoredIndex = parsed.current_index;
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
        Math.min(paperJson.questions.length - 1, Math.max(0, restoredIndex))
      );
      setAttemptId(startJson.attempt_id);
      lastSyncMsRef.current = Date.now();
      router.prefetch(`/mock-tests/exam/${encodeURIComponent(slug)}/result/${startJson.attempt_id}`);
    } catch {
      setLoadError('Network error starting mock test.');
    } finally {
      setStarting(false);
    }
  }

  useEffect(() => {
    startOrResumeRef.current = startOrResume;
  });

  useEffect(() => {
    if (
      access?.owned &&
      access.active_attempt_id &&
      !attemptId &&
      !starting &&
      !loadError &&
      !autoResumedRef.current
    ) {
      autoResumedRef.current = true;
      void startOrResumeRef.current?.();
    }
  }, [access, attemptId, starting, loadError]);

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

  const subjectGroups = useMemo(() => {
    const groups: Array<{ subject: string; items: Array<{ id: string; idx: number }> }> = [];
    const byName = new Map<string, Array<{ id: string; idx: number }>>();
    paper.forEach((item, idx) => {
      const label = item.subject?.trim() || test?.subject?.trim() || 'Questions';
      const arr = byName.get(label) ?? [];
      arr.push({ id: item.id, idx });
      byName.set(label, arr);
    });
    for (const [subject, items] of byName.entries()) {
      groups.push({ subject, items });
    }
    return groups;
  }, [paper, test?.subject]);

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
  // ACTIVE EXAM SCREEN (Classic Two-Column CBT Layout, Mobile-first 360px+)
  // ---------------------------------------------------------------------------
  if (attemptId && paper.length > 0) {
    const q = paper[currentIndex];
    const resp = responses[q.id];
    const isRed = remainingMs <= 60 * 1000;
    const isAmber = !isRed && remainingMs <= 10 * 60 * 1000;
    const clock = splitTimer(remainingMs);
    const subjectLabel = q.subject?.trim() || test.subject?.trim() || 'Nursing & General';

    const renderPaletteGrid = (onPick?: () => void) => (
      <div className="space-y-4">
        {subjectGroups.map((group) => (
          <div key={group.subject}>
            <div className="bg-[#E5E7EB] px-3 py-1.5 text-center text-xs font-semibold text-[#1F2937]">
              {group.subject}
            </div>
            <div className="grid grid-cols-5 gap-2 p-3 sm:grid-cols-6 lg:grid-cols-5">
              {group.items.map(({ id, idx }) => {
                const r = responses[id];
                const isCur = idx === currentIndex;
                const isAns = Boolean(r?.o);
                const isRev = Boolean(r?.r);
                const isVis = visited.has(idx);

                let cls = 'bg-[#E5E7EB] text-[#374151] hover:bg-[#D1D5DB]';
                if (isCur) {
                  cls = 'bg-[#1D63B8] text-white ring-2 ring-[#1D63B8]/30';
                } else if (isRev) {
                  cls = 'bg-[#B91C1C] text-white';
                } else if (isAns) {
                  cls = 'bg-[#15803D] text-white';
                } else if (isVis) {
                  cls = 'bg-[#D97706] text-white';
                }

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      navigateTo(idx);
                      onPick?.();
                    }}
                    className={`flex h-9 w-full items-center justify-center rounded-md text-xs font-bold transition-colors ${cls}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );

    return (
      <div className="mt-exam-protected relative w-full max-w-full overflow-x-hidden rounded-xl border border-slate-300 bg-white shadow-md">
        {privacyShield && test.light_deterrents ? (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
            <p className="text-lg font-bold">Exam Screen Protected</p>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-300">
              Question content is hidden while the window is unfocused or capture keys are pressed.
              Your server timer continues running.
            </p>
            <button
              type="button"
              onClick={() => setPrivacyShield(false)}
              className="mt-5 min-h-[44px] rounded-full bg-[#15803D] px-6 text-sm font-semibold text-white hover:bg-[#166534]"
            >
              Resume Exam View
            </button>
          </div>
        ) : null}
        <div className="sr-only" aria-live="polite">
          {announcement}
        </div>

        <div className="grid min-w-0 grid-cols-1 lg:grid-cols-[1fr_300px]">
          {/* LEFT MAIN QUESTION COLUMN */}
          <div className="flex min-w-0 min-h-[calc(100vh-3rem)] flex-col justify-between border-slate-200 lg:border-r">
            <div className="min-w-0">
              {/* Top Grey Title Bar */}
              <div className="sticky top-0 z-20 flex items-center justify-between gap-2 bg-[#E5E7EB] px-3 py-2.5 sm:static sm:px-6">
                <h1 className="min-w-0 flex-1 truncate text-xs font-bold text-[#1F2937] sm:text-base">
                  {test.title}
                </h1>
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <span className="hidden text-[11px] font-medium text-[#4B5563] sm:inline">
                    {saveBadge}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold lg:hidden ${
                      isRed
                        ? 'bg-rose-100 text-rose-800'
                        : isAmber
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-white text-[#1F2937]'
                    }`}
                  >
                    {clock.hh}:{clock.mm}:{clock.ss}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPaletteOpenMobile((p) => !p)}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#1F2937] lg:hidden"
                  >
                    Palette
                  </button>
                </div>
              </div>

              {/* Segment Switcher Bar (e.g., Nursing <-> Non-Nursing) */}
              {subjectGroups.length > 1 ? (
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-[#F8FAFC] px-4 py-2 sm:px-6">
                  <span className="text-[11px] font-bold tracking-wide text-[#6B7280] uppercase">
                    Sections:
                  </span>
                  {subjectGroups.map((group) => {
                    const isActiveSection = group.subject === subjectLabel;
                    const firstIdx = group.items[0]?.idx ?? 0;
                    const answeredInSec = group.items.filter((it) => Boolean(responses[it.id]?.o)).length;
                    return (
                      <button
                        key={group.subject}
                        type="button"
                        onClick={() => navigateTo(firstIdx)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                          isActiveSection
                            ? 'bg-[#1D63B8] text-white shadow-2xs'
                            : 'border border-slate-300 bg-white text-[#1F2937] hover:bg-slate-100'
                        }`}
                      >
                        <span>{group.subject}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                            isActiveSection ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {answeredInSec}/{group.items.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {/* Question Body */}
              <div
                className={`relative p-4 sm:p-8 ${test.light_deterrents ? 'select-none' : ''}`}
                onContextMenu={test.light_deterrents ? (e) => e.preventDefault() : undefined}
              >
                {test.light_deterrents ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.045] select-none"
                  >
                    <div className="grid -rotate-12 grid-cols-3 gap-12 pt-8 text-xs font-bold tracking-wider text-slate-900">
                      {Array.from({ length: 12 }).map((_, wIdx) => (
                        <span key={wIdx} className="truncate">
                          {access?.student_label || 'MED MINDSET WITH LX'}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <h2 className="text-base font-bold text-[#1F2937] sm:text-lg">
                    {subjectLabel} - Question {currentIndex + 1}
                  </h2>
                  <span className="text-xs font-medium text-[#6B7280]">
                    +{test.marks_correct} / -{test.marks_negative}
                  </span>
                </div>

                <div
                  className={`mt-4 min-w-0 ${test.light_deterrents ? 'select-none' : ''}`}
                  onContextMenu={test.light_deterrents ? (e) => e.preventDefault() : undefined}
                >
                  <p className="break-words whitespace-pre-line text-[15px] leading-relaxed text-[#1F2937] sm:text-base">
                    {q.body}
                  </p>
                  {q.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={q.image_url}
                      alt={`Question ${currentIndex + 1} diagram`}
                      loading="lazy"
                      className="mt-4 max-h-72 max-w-full rounded-lg border border-slate-200 object-contain"
                    />
                  ) : null}
                </div>

                {/* Options */}
                <div
                  className="mt-6 space-y-3"
                  role="radiogroup"
                  aria-label={`Question ${currentIndex + 1} options`}
                >
                  {q.options.map((opt) => {
                    const selected = resp?.o === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg px-2 py-2 text-sm text-[#1F2937] transition-colors hover:bg-slate-50"
                      >
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          checked={selected}
                          onChange={() => updateAnswer(q.id, opt.id)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-bold ${
                            selected
                              ? 'border-[#15803D] bg-[#15803D] text-white'
                              : 'border-slate-400 bg-white text-transparent'
                          }`}
                        >
                          ✓
                        </span>
                        <span className="font-semibold uppercase text-[#374151]">{opt.id}.</span>
                        <span className="min-w-0 flex-1 break-words text-[14px] leading-relaxed sm:text-[15px]">
                          {opt.text}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Controls + Legend */}
            <div className="border-t border-slate-200 bg-white px-4 py-4 sm:px-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateAnswer(q.id, resp?.o ?? null, true)}
                    className="min-h-[38px] rounded-full bg-[#B91C1C] px-4 text-xs font-semibold text-white hover:bg-[#991B1B]"
                  >
                    {resp?.r ? 'Marked ★' : 'Mark for review'}
                  </button>

                  <div className="inline-flex overflow-hidden rounded-full bg-[#1D63B8] text-xs font-semibold text-white">
                    <button
                      type="button"
                      disabled={currentIndex === 0}
                      onClick={() => navigateTo(Math.max(0, currentIndex - 1))}
                      className="min-h-[38px] border-r border-white/25 px-4 hover:bg-[#1E40AF] disabled:opacity-45"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={currentIndex === paper.length - 1}
                      onClick={() => navigateTo(Math.min(paper.length - 1, currentIndex + 1))}
                      className="min-h-[38px] px-4 hover:bg-[#1E40AF] disabled:opacity-45"
                    >
                      Next
                    </button>
                  </div>

                  {resp?.o ? (
                    <button
                      type="button"
                      onClick={() => updateAnswer(q.id, null)}
                      className="min-h-[38px] rounded-full border border-slate-300 px-3.5 text-xs font-semibold text-[#4B5563] hover:bg-slate-50"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmSubmit(true)}
                  className="min-h-[38px] rounded-full bg-[#15803D] px-5 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  Submit Test
                </button>
              </div>

              {/* Legend */}
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 pt-3 text-xs text-[#4B5563]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1D63B8]" /> Current
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#D1D5DB]" /> Not Attempted
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" /> Answered
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" /> Not Answered
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#B91C1C]" /> Review
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR: TIME LEFT + PALETTE */}
          <aside className="hidden bg-[#F8FAFC] lg:block">
            <div className="bg-[#E5E7EB] px-4 py-2.5 text-center text-sm font-bold text-[#1F2937]">
              Time Left
            </div>
            <div className="grid grid-cols-3 gap-2 bg-white px-4 py-5 text-center">
              <div>
                <p
                  className={`text-2xl font-bold ${
                    isRed ? 'text-[#B91C1C]' : isAmber ? 'text-[#D97706]' : 'text-[#1F2937]'
                  }`}
                >
                  {clock.hh}
                </p>
                <p className="text-[11px] text-[#6B7280]">hours</p>
              </div>
              <div>
                <p
                  className={`text-2xl font-bold ${
                    isRed ? 'text-[#B91C1C]' : isAmber ? 'text-[#D97706]' : 'text-[#1F2937]'
                  }`}
                >
                  {clock.mm}
                </p>
                <p className="text-[11px] text-[#6B7280]">minutes</p>
              </div>
              <div>
                <p
                  className={`text-2xl font-bold ${
                    isRed ? 'text-[#B91C1C]' : isAmber ? 'text-[#D97706]' : 'text-[#1F2937]'
                  }`}
                >
                  {clock.ss}
                </p>
                <p className="text-[11px] text-[#6B7280]">seconds</p>
              </div>
            </div>

            <div className="max-h-[calc(100vh-14rem)] overflow-y-auto">{renderPaletteGrid()}</div>
          </aside>
        </div>

        {/* Mobile Palette Sheet */}
        {paletteOpenMobile ? (
          <div className="fixed inset-0 z-40 flex items-end bg-slate-900/40 lg:hidden">
            <div className="max-h-[75vh] w-full overflow-y-auto rounded-t-3xl bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#1F2937]">Question Palette</h2>
                <button
                  type="button"
                  onClick={() => setPaletteOpenMobile(false)}
                  className="rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
              {renderPaletteGrid(() => setPaletteOpenMobile(false))}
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
              {submitError ? (
                <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  {submitError}
                </div>
              ) : null}
              {!timeUpNotice ? (
                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setConfirmSubmit(false);
                      setSubmitError(null);
                    }}
                    className="min-h-[44px] rounded-full border border-slate-300 px-4 text-sm font-semibold text-[#486581] disabled:opacity-50"
                  >
                    Back to Exam
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSubmit(false)}
                    className="min-h-[44px] rounded-full bg-[#15803D] px-5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {submitting ? 'Submitting...' : submitError ? 'Retry Submit' : 'Confirm Submit'}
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
              {test.category === 'NORCET PYQ'
                ? `Unlock ${test.title} via NORCET PYQ Bundle`
                : `Unlock ${test.title} — ₹${(test.price_paise / 100).toFixed(0)}`}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#486581]">
              {test.category === 'NORCET PYQ'
                ? 'NORCET Previous Year Papers are unlocked together through the NORCET PYQ Bundle on your Dashboard.'
                : 'Pay securely via Cashfree UPI / Cards / NetBanking from your Student Dashboard to unlock this test automatically.'}
            </p>
          </div>

          {paymentStatusMsg ? (
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-[#0B1F3A]">
              {paymentStatusMsg}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#0D7A5F] px-6 text-sm font-semibold text-white hover:bg-[#095C47]"
            >
              Pay ₹{(test.price_paise / 100).toFixed(0)} on Dashboard →
            </Link>
            <button
              type="button"
              disabled={checkingPayment}
              onClick={() => void recheckPaymentAccess()}
              className="min-h-[44px] rounded-full border border-slate-300 bg-white px-5 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-60"
            >
              {checkingPayment ? 'Checking...' : "I've Paid — Verify & Start"}
            </button>
          </div>
          <p className="text-xs leading-relaxed text-amber-950">
            <strong>Amount deducted but test not activated?</strong> Please make a new payment to unlock immediately — the deducted amount will be refunded.{' '}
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
      ) : (
        <div className="mt-6 space-y-4">
          {!activeAttemptId ? (
            <div className="space-y-4">
              <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#0B1F3A]">
                    Full Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Enter your full name"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B1F3A]">
                    City <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={studentCity}
                    onChange={(e) => setStudentCity(e.target.value)}
                    placeholder="Enter your city"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
                  />
                </div>
                {profileError ? (
                  <p className="text-xs font-semibold text-rose-700 sm:col-span-2">{profileError}</p>
                ) : null}
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#243B53] sm:text-sm">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0D7A5F]"
                />
                <span>I have read and agree to the examination instructions above.</span>
              </label>
            </div>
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
