import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function GET(request: NextRequest) {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`st_attempts:${student.studentId}`, 60, MT_RATE_LIMITS.publicList, {
      skipDb: true,
    });
    const url = new URL(request.url);
    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1);
    const pageSize = 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const db = getMtServiceDb();
    const { data: attempts, error, count } = await db
      .from('mt_attempts')
      .select(
        'id, test_id, attempt_no, status, ranked, started_at, submitted_at, score, correct, wrong, unattempted, accuracy',
        { count: 'exact' }
      )
      .eq('student_id', student.studentId)
      .order('started_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    const testIds = [...new Set((attempts ?? []).map((a) => a.test_id as string))];
    const testMap = new Map<string, { title: string; slug: string }>();
    if (testIds.length > 0) {
      const { data: tests } = await db
        .from('mt_tests')
        .select('id, title, slug')
        .in('id', testIds);
      for (const t of tests ?? []) {
        testMap.set(t.id as string, {
          title: t.title as string,
          slug: t.slug as string,
        });
      }
    }

    const items = (attempts ?? []).map((a) => {
      const t = testMap.get(a.test_id as string);
      return {
        ...a,
        score: a.score !== null ? Number(a.score) : null,
        accuracy: a.accuracy !== null ? Number(a.accuracy) : null,
        test_title: t?.title ?? 'Mock Test',
        test_slug: t?.slug ?? '',
      };
    });

    return NextResponse.json({
      attempts: items,
      page,
      pageSize,
      total: count ?? items.length,
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
