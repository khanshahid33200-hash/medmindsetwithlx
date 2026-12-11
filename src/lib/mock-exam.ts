import { unstable_cache, revalidatePath, revalidateTag } from 'next/cache';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { createServiceSupabaseClient } from '@/lib/supabase/service';

export interface MockQuestion {
  q: string;
  o: [string, string, string, string] | string[];
  a: number;
}

export interface SanitizedMockQuestion {
  q: string;
  o: string[];
}

export interface MockTestRecord {
  id: string;
  slug: string;
  title: string;
  exam_title: string;
  tagline: string;
  section: string;
  note: string;
  duration_minutes: number;
  plus_marks: number;
  minus_marks: number;
  grace_ms: number;
  is_open: boolean;
  access_code: string;
  one_attempt: boolean;
  show_review: boolean;
  questions: MockQuestion[];
}

export interface PublicMockTestSummary {
  id: string;
  slug: string;
  title: string;
  exam_title: string;
  tagline: string;
  section: string;
  note: string;
  duration_minutes: number;
  plus_marks: number;
  minus_marks: number;
  is_open: boolean;
  question_count: number;
}

export interface MockAttemptRecord {
  id: string;
  test_id: string;
  student_name: string;
  phone: string;
  email: string;
  city: string;
  status: 'in_progress' | 'submitted' | 'auto';
  started_at: number;
  last_seen_at: number;
  submitted_at: number | null;
  time_taken_ms: number | null;
  answers: (number | null)[];
  answered_count: number;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  score: number;
  is_late: boolean;
}

export interface MockAttemptResult {
  attemptId: string;
  status: 'in_progress' | 'submitted' | 'auto';
  late: boolean;
  name: string;
  phone: string;
  city: string;
  score: number;
  correct: number;
  wrong: number;
  skipped: number;
  timeTaken: number;
  total: number;
  answers: (number | null)[];
  key: number[] | null;
  canRetake: boolean;
}

export interface MeritRankRow {
  rank: number;
  name: string;
  score: number;
  reattempted: boolean;
  city?: string;
  attempts?: { n: number; score: number; timeTaken: number }[];
}

export interface MeritListResponse {
  title: string;
  slug: string;
  total: number;
  updatedAt: number;
  ranks: MeritRankRow[];
  totalRanked: number;
  myRank: number | null;
  myIndex: number;
}

export class MockExamError extends Error {
  status: number;
  extra?: Record<string, unknown>;
  constructor(status: number, message: string, extra?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export function revalidateMockExam(slug = 'gims-mock-1') {
  revalidateTag(CACHE_TAGS.mockExam, 'max');
  revalidatePath('/mock-tests');
  revalidatePath(`/mock-tests/${slug}`);
  revalidatePath(`/mock-tests/${slug}/ranks`);
}

function normalizeText(value: unknown): string {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

function sameName(a: string, b: string): boolean {
  return normalizeText(a).toLowerCase() === normalizeText(b).toLowerCase();
}

export function cleanAnswers(arr: unknown, total: number): (number | null)[] {
  return Array.from({ length: total }, (_, idx) => {
    const val = Array.isArray(arr) ? arr[idx] : null;
    return Number.isInteger(val) && val >= 0 && val <= 3 ? (val as number) : null;
  });
}

export function scoreAttempt(
  questions: MockQuestion[],
  answers: (number | null)[],
  plusMarks: number,
  minusMarks: number
) {
  let correct = 0;
  let wrong = 0;
  for (let i = 0; i < questions.length; i++) {
    const ans = answers[i];
    if (ans === null || ans === undefined) continue;
    if (ans === questions[i].a) correct++;
    else wrong++;
  }
  const score = Math.round((correct * plusMarks - wrong * minusMarks) * 100) / 100;
  return {
    correct,
    wrong,
    skipped: questions.length - correct - wrong,
    score,
  };
}

function isExpired(attempt: MockAttemptRecord, durationMs: number, graceMs: number, now = Date.now()) {
  return attempt.status === 'in_progress' && now > attempt.started_at + durationMs + graceMs;
}

export const getMockTestBySlug = unstable_cache(
  async (slug: string): Promise<MockTestRecord | null> => {
    const supabase = createServiceSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from('mock_tests')
      .select(
        'id, slug, title, exam_title, tagline, section, note, duration_minutes, plus_marks, minus_marks, grace_ms, is_open, access_code, one_attempt, show_review, questions'
      )
      .eq('slug', slug)
      .maybeSingle();

    if (error || !data) return null;

    return {
      ...(data as Omit<MockTestRecord, 'plus_marks' | 'minus_marks'>),
      plus_marks: Number(data.plus_marks ?? 1),
      minus_marks: Number(data.minus_marks ?? 0.25),
      questions: Array.isArray(data.questions) ? (data.questions as MockQuestion[]) : [],
    };
  },
  ['mock-test-by-slug'],
  { revalidate: 60, tags: [CACHE_TAGS.mockExam] }
);

export const getPublicMockTests = unstable_cache(
  async (): Promise<PublicMockTestSummary[]> => {
    const supabase = createServiceSupabaseClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from('mock_tests')
      .select(
        'id, slug, title, exam_title, tagline, section, note, duration_minutes, plus_marks, minus_marks, is_open, questions'
      )
      .order('created_at', { ascending: true });

    if (error || !data) return [];

    return data.map((row) => ({
      id: row.id as string,
      slug: row.slug as string,
      title: row.title as string,
      exam_title: row.exam_title as string,
      tagline: row.tagline as string,
      section: row.section as string,
      note: row.note as string,
      duration_minutes: Number(row.duration_minutes ?? 120),
      plus_marks: Number(row.plus_marks ?? 1),
      minus_marks: Number(row.minus_marks ?? 0.25),
      is_open: Boolean(row.is_open),
      question_count: Array.isArray(row.questions) ? row.questions.length : 0,
    }));
  },
  ['public-mock-tests-list'],
  { revalidate: 300, tags: [CACHE_TAGS.mockExam] }
);

async function finalizeAttemptRow(
  attempt: MockAttemptRecord,
  test: MockTestRecord,
  answersInput: unknown,
  how: 'submitted' | 'auto'
): Promise<MockAttemptRecord> {
  const supabase = createServiceSupabaseClient();
  if (!supabase) throw new MockExamError(503, 'Database is not configured.');

  const now = Date.now();
  const durationMs = test.duration_minutes * 60 * 1000;
  const deadline = attempt.started_at + durationMs;
  const cleaned = cleanAnswers(answersInput, test.questions.length);
  const answeredCount = cleaned.filter((x) => x !== null).length;
  const scored = scoreAttempt(test.questions, cleaned, test.plus_marks, test.minus_marks);
  const submittedAt = how === 'auto' ? deadline : now;
  const isLate = how === 'submitted' && now > deadline + test.grace_ms;
  const timeTakenMs = Math.max(0, Math.min(submittedAt, deadline) - attempt.started_at);

  const updates = {
    answers: cleaned,
    answered_count: answeredCount,
    correct_count: scored.correct,
    wrong_count: scored.wrong,
    skipped_count: scored.skipped,
    score: scored.score,
    status: how,
    submitted_at: submittedAt,
    is_late: isLate,
    time_taken_ms: timeTakenMs,
    last_seen_at: now,
  };

  const { data, error } = await supabase
    .from('mock_test_attempts')
    .update(updates)
    .eq('id', attempt.id)
    .select('*')
    .single();

  if (error || !data) {
    throw new MockExamError(500, 'Could not save your submitted attempt.');
  }

  return {
    ...(data as MockAttemptRecord),
    score: Number(data.score ?? 0),
  };
}

export function buildResultPayload(
  attempt: MockAttemptRecord,
  test: MockTestRecord
): MockAttemptResult {
  return {
    attemptId: attempt.id,
    status: attempt.status,
    late: Boolean(attempt.is_late),
    name: attempt.student_name,
    phone: attempt.phone,
    city: attempt.city,
    score: Number(attempt.score ?? 0),
    correct: Number(attempt.correct_count ?? 0),
    wrong: Number(attempt.wrong_count ?? 0),
    skipped: Number(attempt.skipped_count ?? 0),
    timeTaken: Number(attempt.time_taken_ms ?? 0),
    total: test.questions.length,
    answers: cleanAnswers(attempt.answers, test.questions.length),
    key: test.show_review ? test.questions.map((q) => q.a) : null,
    canRetake: !test.one_attempt && test.is_open,
  };
}

function parseStudentInput(body: Record<string, unknown>) {
  const name = normalizeText(body.name).slice(0, 60);
  let phone = String(body.phone ?? '').replace(/\D/g, '');
  if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2);
  const email = normalizeText(body.email).slice(0, 80);
  const city = normalizeText(body.city).slice(0, 40);

  if (name.length < 2) throw new MockExamError(400, 'Please enter your full name.');
  if (!/^[6-9]\d{9}$/.test(phone)) {
    throw new MockExamError(400, 'Please enter a valid 10-digit mobile number.');
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new MockExamError(400, 'Please enter a valid email, or leave it empty.');
  }
  if (!city) throw new MockExamError(400, 'Please enter your city.');

  return { name, phone, email, city };
}

export async function startOrResumeMockAttempt(slug: string, body: Record<string, unknown>) {
  const supabase = createServiceSupabaseClient();
  if (!supabase) throw new MockExamError(503, 'Database is not configured.');

  const test = await getMockTestBySlug(slug);
  if (!test) {
    throw new MockExamError(
      503,
      'Mock exam table is not initialized yet. Please run migration 006_mock_exam_system.sql in Supabase.'
    );
  }
  if (!test.is_open) {
    throw new MockExamError(403, 'The test is closed right now. Please ask Laxman Sir.');
  }
  if (
    test.access_code &&
    normalizeText(body.code).toLowerCase() !== test.access_code.trim().toLowerCase()
  ) {
    throw new MockExamError(403, 'The access code is not correct. Please check and try again.');
  }

  const student = parseStudentInput(body);
  const durationMs = test.duration_minutes * 60 * 1000;

  const { data: latestRow } = await supabase
    .from('mock_test_attempts')
    .select('*')
    .eq('test_id', test.id)
    .eq('phone', student.phone)
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestRow) {
    let existing = {
      ...(latestRow as MockAttemptRecord),
      score: Number(latestRow.score ?? 0),
    };

    if (existing.status === 'in_progress' && isExpired(existing, durationMs, test.grace_ms)) {
      existing = await finalizeAttemptRow(existing, test, existing.answers, 'auto');
    }

    if (existing.status === 'in_progress') {
      if (!sameName(existing.student_name, student.name)) {
        throw new MockExamError(
          409,
          'This mobile number has already started the test under a different name. Check your details or contact admin.'
        );
      }
      return {
        attemptId: existing.id,
        startedAt: existing.started_at,
        durationMs,
        serverNow: Date.now(),
        answers: cleanAnswers(existing.answers, test.questions.length),
        resumed: true,
      };
    }

    if (test.one_attempt) {
      if (!sameName(existing.student_name, student.name)) {
        throw new MockExamError(
          409,
          'This mobile number has already completed the test under a different name.'
        );
      }
      return {
        finished: true,
        attemptId: existing.id,
        result: buildResultPayload(existing, test),
      };
    }
  }

  const now = Date.now();
  const emptyAnswers = Array(test.questions.length).fill(null);

  const { data: created, error } = await supabase
    .from('mock_test_attempts')
    .insert({
      test_id: test.id,
      student_name: student.name,
      phone: student.phone,
      email: student.email,
      city: student.city,
      status: 'in_progress',
      started_at: now,
      last_seen_at: now,
      answers: emptyAnswers,
      answered_count: 0,
    })
    .select('id, started_at')
    .single();

  if (error || !created) {
    throw new MockExamError(500, 'Could not start your test attempt. Please try again.');
  }

  return {
    attemptId: created.id as string,
    startedAt: Number(created.started_at),
    durationMs,
    serverNow: now,
    answers: emptyAnswers,
    resumed: false,
  };
}

export async function saveMockAttemptProgress(
  slug: string,
  attemptId: string,
  answersInput: unknown
) {
  const supabase = createServiceSupabaseClient();
  if (!supabase) throw new MockExamError(503, 'Database is not configured.');

  const test = await getMockTestBySlug(slug);
  if (!test) throw new MockExamError(404, 'Mock test not found.');

  const { data: attemptRow } = await supabase
    .from('mock_test_attempts')
    .select('*')
    .eq('id', attemptId)
    .eq('test_id', test.id)
    .maybeSingle();

  if (!attemptRow) {
    throw new MockExamError(404, 'Your attempt was not found. It may have been reset by admin.', {
      gone: true,
    });
  }

  const attempt = attemptRow as MockAttemptRecord;
  const durationMs = test.duration_minutes * 60 * 1000;

  if (attempt.status !== 'in_progress') {
    return { ok: true, finished: true };
  }

  if (isExpired(attempt, durationMs, test.grace_ms)) {
    await finalizeAttemptRow(attempt, test, attempt.answers, 'auto');
    return { ok: true, finished: true };
  }

  const cleaned = cleanAnswers(answersInput, test.questions.length);
  const answeredCount = cleaned.filter((x) => x !== null).length;

  await supabase
    .from('mock_test_attempts')
    .update({
      answers: cleaned,
      answered_count: answeredCount,
      last_seen_at: Date.now(),
    })
    .eq('id', attempt.id)
    .eq('status', 'in_progress');

  return { ok: true, serverNow: Date.now() };
}

export async function submitMockAttempt(
  slug: string,
  attemptId: string,
  answersInput: unknown
) {
  const supabase = createServiceSupabaseClient();
  if (!supabase) throw new MockExamError(503, 'Database is not configured.');

  const test = await getMockTestBySlug(slug);
  if (!test) throw new MockExamError(404, 'Mock test not found.');

  const { data: attemptRow } = await supabase
    .from('mock_test_attempts')
    .select('*')
    .eq('id', attemptId)
    .eq('test_id', test.id)
    .maybeSingle();

  if (!attemptRow) {
    throw new MockExamError(404, 'Your attempt was not found. It may have been reset by admin.', {
      gone: true,
    });
  }

  let attempt = {
    ...(attemptRow as MockAttemptRecord),
    score: Number(attemptRow.score ?? 0),
  };

  if (attempt.status === 'in_progress') {
    attempt = await finalizeAttemptRow(attempt, test, answersInput, 'submitted');
  }

  return { result: buildResultPayload(attempt, test) };
}

export async function getMockMeritList(
  slug: string,
  attemptId = '',
  withCity = true
): Promise<MeritListResponse> {
  const test = await getMockTestBySlug(slug);
  if (!test) {
    return {
      title: 'GIMS Mock Test – 1',
      slug,
      total: 100,
      updatedAt: Date.now(),
      ranks: [],
      totalRanked: 0,
      myRank: null,
      myIndex: -1,
    };
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return {
      title: test.title,
      slug: test.slug,
      total: test.questions.length,
      updatedAt: Date.now(),
      ranks: [],
      totalRanked: 0,
      myRank: null,
      myIndex: -1,
    };
  }

  // Select only minimal columns (no answers/email/phone exposed) for low bandwidth
  const { data } = await supabase
    .from('mock_test_attempts')
    .select('id, student_name, phone, city, status, started_at, time_taken_ms, score')
    .eq('test_id', test.id)
    .neq('status', 'in_progress')
    .order('started_at', { ascending: true });

  const rows = (data ?? []) as {
    id: string;
    student_name: string;
    phone: string;
    city: string;
    status: string;
    started_at: number;
    time_taken_ms: number | null;
    score: number | string;
  }[];

  const byStudent = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = row.phone || row.student_name.toLowerCase();
    const list = byStudent.get(key) ?? [];
    list.push(row);
    byStudent.set(key, list);
  }

  const grouped = [...byStudent.values()].sort((gx, gy) => {
    const x = gx[0];
    const y = gy[0];
    const sx = Number(x.score ?? 0);
    const sy = Number(y.score ?? 0);
    if (sy !== sx) return sy - sx;
    const tx = Number(x.time_taken_ms ?? 0);
    const ty = Number(y.time_taken_ms ?? 0);
    if (tx !== ty) return tx - ty;
    return Number(x.started_at) - Number(y.started_at);
  });

  let lastRank = 0;
  let myRank: number | null = null;
  let myIndex = -1;

  const ranks: MeritRankRow[] = grouped.map((group, idx) => {
    const first = group[0];
    const prevFirst = idx > 0 ? grouped[idx - 1][0] : null;
    const firstScore = Number(first.score ?? 0);
    const prevScore = prevFirst ? Number(prevFirst.score ?? 0) : null;
    const rank = prevScore !== null && firstScore === prevScore ? lastRank : idx + 1;
    lastRank = rank;

    if (attemptId && group.some((item) => item.id === attemptId)) {
      myRank = rank;
      myIndex = idx;
    }

    const reattempted = group.length > 1;
    const entry: MeritRankRow = {
      rank,
      name: first.student_name,
      score: firstScore,
      reattempted,
    };
    if (withCity) entry.city = first.city || '';
    if (reattempted) {
      entry.attempts = group.map((item, aIdx) => ({
        n: aIdx + 1,
        score: Number(item.score ?? 0),
        timeTaken: Number(item.time_taken_ms ?? 0),
      }));
    }
    return entry;
  });

  return {
    title: test.title,
    slug: test.slug,
    total: test.questions.length,
    updatedAt: Date.now(),
    ranks,
    totalRanked: ranks.length,
    myRank,
    myIndex,
  };
}
