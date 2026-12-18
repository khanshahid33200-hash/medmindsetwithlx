import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireAdmin, writeMtAuditLog } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

const updateTestSchema = z
  .object({
    title: z.string().trim().min(2).max(160).optional(),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
    category: z.string().trim().max(80).nullable().optional(),
    subject: z.string().trim().max(80).nullable().optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    instructions: z.string().trim().max(4000).nullable().optional(),
    duration_min: z.number().int().min(1).max(300).optional(),
    marks_correct: z.number().positive().max(100).optional(),
    marks_negative: z.number().min(0).max(100).optional(),
    price_paise: z.number().int().min(0).max(1000000).optional(),
    payment_url: z.string().trim().max(500).nullable().optional(),
    starts_at: z.string().datetime().nullable().optional(),
    ends_at: z.string().datetime().nullable().optional(),
    answers_release: z.enum(['after_submit', 'after_window']).optional(),
    practice_after_close: z.boolean().optional(),
    light_deterrents: z.boolean().optional(),
    shuffle_questions: z.boolean().optional(),
    shuffle_options: z.boolean().optional(),
  })
  .strict();

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin);

    const { id } = await context.params;
    const db = getMtServiceDb();

    const { data: test, error } = await db
      .from('mt_tests')
      .select(
        'id, slug, title, category, subject, description, instructions, duration_min, marks_correct, marks_negative, price_paise, payment_url, status, starts_at, ends_at, answers_release, practice_after_close, light_deterrents, shuffle_questions, shuffle_options, key_version, created_at, updated_at'
      )
      .eq('id', id)
      .maybeSingle();

    if (error || !test) {
      throw new MtApiError('NOT_FOUND', 'Mock test not found.', 404);
    }

    const [{ data: questions }, { data: attempts }] = await Promise.all([
      db
        .from('mt_questions')
        .select('id, test_id, position, subject, body, image_url, options, status')
        .eq('test_id', id)
        .order('position', { ascending: true }),
      db
        .from('mt_attempts')
        .select(
          'id, student_id, attempt_no, status, ranked, score, correct, wrong, unattempted, accuracy, started_at, expires_at, submitted_at'
        )
        .eq('test_id', id)
        .order('started_at', { ascending: false }),
    ]);

    const nowMs = Date.now();
    const attemptList = attempts ?? [];
    const activeStudentIds = new Set<string>();
    const uniqueAttemptedIds = new Set<string>();
    const uniqueSubmittedIds = new Set<string>();
    let submittedCount = 0;
    let inProgressCount = 0;
    let bestScore: number | null = null;
    let lowestScore: number | null = null;
    let scoreSum = 0;
    let scoreCount = 0;
    let accSum = 0;
    let accCount = 0;

    for (const a of attemptList) {
      const sid = a.student_id as string;
      const st = String(a.status || '');
      if (sid) uniqueAttemptedIds.add(sid);

      if (st === 'in_progress') {
        inProgressCount += 1;
        const expMs = new Date(String(a.expires_at || '')).getTime();
        if (sid && Number.isFinite(expMs) && expMs > nowMs) {
          activeStudentIds.add(sid);
        }
      } else {
        submittedCount += 1;
        if (sid) uniqueSubmittedIds.add(sid);
        if (a.score !== null && a.score !== undefined) {
          const sc = Number(a.score);
          if (Number.isFinite(sc)) {
            if (bestScore === null || sc > bestScore) bestScore = sc;
            if (lowestScore === null || sc < lowestScore) lowestScore = sc;
            scoreSum += sc;
            scoreCount += 1;
          }
        }
        if (a.accuracy !== null && a.accuracy !== undefined) {
          const ac = Number(a.accuracy);
          if (Number.isFinite(ac)) {
            accSum += ac;
            accCount += 1;
          }
        }
      }
    }

    const topAttempts = attemptList.slice(0, 30);
    const topStudentIds = [...new Set(topAttempts.map((a) => a.student_id as string).filter(Boolean))];
    const studentMap = new Map<string, { full_name: string; email: string }>();
    if (topStudentIds.length > 0) {
      const { data: profiles } = await db
        .from('mt_student_profiles')
        .select('student_id, full_name, email')
        .in('student_id', topStudentIds);
      for (const p of profiles ?? []) {
        studentMap.set(p.student_id as string, {
          full_name: (p.full_name as string) || 'Student',
          email: (p.email as string) || '',
        });
      }
    }

    const analytics = {
      active_students_now: activeStudentIds.size,
      unique_attempted: uniqueAttemptedIds.size,
      unique_submitted: uniqueSubmittedIds.size,
      total_attempts: attemptList.length,
      submitted_attempts: submittedCount,
      in_progress_attempts: inProgressCount,
      completion_rate:
        attemptList.length > 0 ? Math.round((submittedCount / attemptList.length) * 100) : 0,
      best_score: bestScore,
      lowest_score: lowestScore,
      avg_score: scoreCount > 0 ? Number((scoreSum / scoreCount).toFixed(2)) : null,
      avg_accuracy: accCount > 0 ? Number((accSum / accCount).toFixed(1)) : null,
      recent_attempts: topAttempts.map((a) => {
        const prof = studentMap.get(a.student_id as string);
        const expMs = new Date(String(a.expires_at || '')).getTime();
        const isActiveNow =
          a.status === 'in_progress' && Number.isFinite(expMs) && expMs > nowMs;
        return {
          id: a.id,
          student_name: prof?.full_name || 'Student',
          student_email: prof?.email || '',
          attempt_no: a.attempt_no,
          status: a.status,
          is_active_now: isActiveNow,
          ranked: a.ranked,
          score: a.score !== null && a.score !== undefined ? Number(a.score) : null,
          correct: a.correct,
          wrong: a.wrong,
          accuracy: a.accuracy !== null && a.accuracy !== undefined ? Number(a.accuracy) : null,
          started_at: a.started_at,
          submitted_at: a.submitted_at,
        };
      }),
    };

    const attemptCount = attemptList.length;

    const qIds = (questions ?? []).map((q) => q.id as string);
    const keyMap = new Map<string, { correct_option: string; explanation: string | null }>();
    if (qIds.length > 0) {
      const { data: keys } = await db
        .from('mt_question_keys')
        .select('question_id, correct_option, explanation')
        .in('question_id', qIds);
      for (const k of keys ?? []) {
        keyMap.set(k.question_id as string, {
          correct_option: k.correct_option as string,
          explanation: (k.explanation as string | null) ?? null,
        });
      }
    }

    const mergedQuestions = (questions ?? []).map((q) => {
      const key = keyMap.get(q.id as string);
      return {
        ...q,
        correct_option: key?.correct_option ?? 'a',
        explanation: key?.explanation ?? '',
      };
    });

    return NextResponse.json({
      test: {
        ...test,
        marks_correct: Number(test.marks_correct),
        marks_negative: Number(test.marks_negative),
      },
      questions: mergedQuestions,
      attemptCount: attemptCount ?? 0,
      analytics,
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin);

    const { id } = await context.params;
    const body = updateTestSchema.parse(await request.json());

    const db = getMtServiceDb();
    const { data: existing } = await db
      .from('mt_tests')
      .select('id, starts_at, ends_at')
      .eq('id', id)
      .maybeSingle();

    if (!existing) {
      throw new MtApiError('NOT_FOUND', 'Mock test not found.', 404);
    }

    const nextStart = body.starts_at !== undefined ? body.starts_at : (existing.starts_at as string | null);
    const nextEnd = body.ends_at !== undefined ? body.ends_at : (existing.ends_at as string | null);
    if (nextStart && nextEnd && new Date(nextEnd) <= new Date(nextStart)) {
      throw new MtApiError('INVALID_WINDOW', 'End time must be after start time.', 400);
    }

    const { data, error } = await db
      .from('mt_tests')
      .update(body)
      .eq('id', id)
      .select('id, slug, title, status')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new MtApiError('DUPLICATE_SLUG', 'Another test already uses that slug.', 409);
      }
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    await writeMtAuditLog(admin.userId, 'update_test', 'mt_tests', id, {
      fields: Object.keys(body),
    });

    return NextResponse.json({ test: data });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
