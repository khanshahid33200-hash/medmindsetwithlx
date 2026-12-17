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

    const [{ data: questions }, { count: attemptCount }] = await Promise.all([
      db
        .from('mt_questions')
        .select('id, test_id, position, subject, body, image_url, options, status')
        .eq('test_id', id)
        .order('position', { ascending: true }),
      db
        .from('mt_attempts')
        .select('id', { count: 'exact', head: true })
        .eq('test_id', id),
    ]);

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
