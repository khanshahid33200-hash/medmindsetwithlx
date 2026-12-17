import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';
import { computeCompetitionRanks } from '@/lib/mt/scoring';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`myrank:${student.studentId}`, 60, MT_RATE_LIMITS.leaderboard, {
      skipDb: true,
    });

    const { id: testId } = await context.params;
    const db = getMtServiceDb();

    const { data: test } = await db
      .from('mt_tests')
      .select('id, status')
      .eq('id', testId)
      .maybeSingle();

    if (!test || test.status === 'draft') {
      throw new MtApiError('NOT_FOUND', 'Mock test not found.', 404);
    }

    if (test.status === 'published') {
      await db.rpc('mt_finalize_expired', { p_test_id: testId });
    }

    const { data: results } = await db
      .from('mt_first_results')
      .select('student_id, score')
      .eq('test_id', testId)
      .order('score', { ascending: false });

    const ranked = computeCompetitionRanks(
      (results ?? []).map((r) => ({
        student_id: r.student_id as string,
        score: Number(r.score),
      }))
    );

    const mine = ranked.find((r) => r.student_id === student.studentId);

    return NextResponse.json(
      {
        rank: mine?.rank ?? null,
        score: mine?.score ?? null,
        total: ranked.length,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return handleMtRouteError(err);
  }
}
