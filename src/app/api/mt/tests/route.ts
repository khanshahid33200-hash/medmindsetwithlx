import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function GET(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    await checkMtRateLimit(`pub_tests:${ip}`, 60, MT_RATE_LIMITS.publicList, { skipDb: true });

    const url = new URL(request.url);
    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1);
    const pageSize = 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const db = getMtServiceDb();
    const { data: tests, error, count } = await db
      .from('mt_tests')
      .select(
        'id, slug, title, category, subject, description, duration_min, marks_correct, marks_negative, price_paise, status, starts_at, ends_at, answers_release',
        { count: 'exact' }
      )
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    const ids = (tests ?? []).map((t) => t.id as string);
    const qCounts = new Map<string, number>();
    if (ids.length > 0) {
      const { data: qRows } = await db.from('mt_questions').select('test_id').in('test_id', ids);
      for (const r of qRows ?? []) {
        const tid = r.test_id as string;
        qCounts.set(tid, (qCounts.get(tid) ?? 0) + 1);
      }
    }

    const items = (tests ?? []).map((t) => ({
      ...t,
      marks_correct: Number(t.marks_correct),
      marks_negative: Number(t.marks_negative),
      question_count: qCounts.get(t.id as string) ?? 0,
    }));

    return NextResponse.json(
      { tests: items, page, pageSize, total: count ?? items.length },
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
