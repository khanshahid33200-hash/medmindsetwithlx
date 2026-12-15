import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireAdmin, writeMtAuditLog } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin);

    const { id } = await context.params;
    const db = getMtServiceDb();

    const { data: test } = await db
      .from('mt_tests')
      .select('id, duration_min, price_paise, starts_at, ends_at, status')
      .eq('id', id)
      .maybeSingle();

    if (!test) {
      throw new MtApiError('NOT_FOUND', 'Mock test not found.', 404);
    }

    if (!test.duration_min || test.duration_min < 1) {
      throw new MtApiError('PUBLISH_CHECK_FAILED', 'Duration must be at least 1 minute.', 400);
    }
    if (test.price_paise === null || test.price_paise < 0) {
      throw new MtApiError('PUBLISH_CHECK_FAILED', 'Price must be 0 or greater.', 400);
    }
    if (test.starts_at && test.ends_at && new Date(test.ends_at) <= new Date(test.starts_at)) {
      throw new MtApiError('PUBLISH_CHECK_FAILED', 'End time must be after start time.', 400);
    }

    const { data: questions } = await db
      .from('mt_questions')
      .select('id')
      .eq('test_id', id);

    if (!questions || questions.length === 0) {
      throw new MtApiError(
        'PUBLISH_CHECK_FAILED',
        'Cannot publish a test with 0 questions. Add at least 1 question first.',
        400
      );
    }

    const qIds = questions.map((q) => q.id as string);
    const { data: keys } = await db
      .from('mt_question_keys')
      .select('question_id, correct_option')
      .in('question_id', qIds);

    const validKeys = new Set(
      (keys ?? [])
        .filter((k) => ['a', 'b', 'c', 'd'].includes(String(k.correct_option)))
        .map((k) => k.question_id as string)
    );

    if (validKeys.size < qIds.length) {
      throw new MtApiError(
        'PUBLISH_CHECK_FAILED',
        'Every question must have a valid answer key (a, b, c, or d) before publishing.',
        400
      );
    }

    const { data: updated, error } = await db
      .from('mt_tests')
      .update({ status: 'published' })
      .eq('id', id)
      .select('id, slug, title, status')
      .single();

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    await writeMtAuditLog(admin.userId, 'publish_test', 'mt_tests', id, {
      question_count: qIds.length,
    });

    return NextResponse.json({ test: updated });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
