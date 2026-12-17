import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit, getClientIp } from '@/lib/mt/rate-limit';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ip = getClientIp(_request);
    await checkMtRateLimit(`pub_test:${ip}`, 60, MT_RATE_LIMITS.publicList, { skipDb: true });

    const { id } = await context.params;
    const db = getMtServiceDb();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

    const { data: test, error } = await db
      .from('mt_tests')
      .select(
        'id, slug, title, category, subject, description, instructions, duration_min, marks_correct, marks_negative, price_paise, payment_url, status, starts_at, ends_at, answers_release, practice_after_close, light_deterrents'
      )
      .eq(isUuid ? 'id' : 'slug', id)
      .maybeSingle();

    if (error || !test || test.status === 'draft') {
      throw new MtApiError('NOT_FOUND', 'Mock test not found.', 404);
    }

    const { count: questionCount } = await db
      .from('mt_questions')
      .select('id', { count: 'exact', head: true })
      .eq('test_id', test.id);

    return NextResponse.json(
      {
        test: {
          ...test,
          marks_correct: Number(test.marks_correct),
          marks_negative: Number(test.marks_negative),
          question_count: questionCount ?? 0,
        },
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        },
      }
    );
  } catch (err) {
    return handleMtRouteError(err);
  }
}
