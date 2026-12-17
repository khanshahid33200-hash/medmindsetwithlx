import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';
import { computeCompetitionRanks } from '@/lib/mt/scoring';

function formatDisplayName(nickname: string | null, fullName: string | null): string {
  if (nickname && nickname.trim().length > 0) return nickname.trim();
  const clean = (fullName || 'Student').trim().replace(/\s+/g, ' ');
  const parts = clean.split(' ');
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`lb:${student.studentId}`, 60, MT_RATE_LIMITS.leaderboard, {
      skipDb: true,
    });

    const { id: testId } = await context.params;
    const url = new URL(request.url);
    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1);
    const pageSize = 50;

    const db = getMtServiceDb();
    const { data: test } = await db
      .from('mt_tests')
      .select('id, title, status')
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
      .select('student_id, score, correct, wrong, unattempted, submitted_at')
      .eq('test_id', testId)
      .order('score', { ascending: false });

    const rankedAll = computeCompetitionRanks(
      (results ?? []).map((r) => ({
        student_id: r.student_id as string,
        score: Number(r.score),
        correct: Number(r.correct ?? 0),
        wrong: Number(r.wrong ?? 0),
        unattempted: Number(r.unattempted ?? 0),
        submitted_at: r.submitted_at as string,
      }))
    );

    const total = rankedAll.length;
    const start = (page - 1) * pageSize;
    const slice = rankedAll.slice(start, start + pageSize);

    const studentIds = slice.map((r) => r.student_id);
    const nameMap = new Map<string, string>();
    if (studentIds.length > 0) {
      const { data: profiles } = await db
        .from('mt_student_profiles')
        .select('student_id, nickname, full_name')
        .in('student_id', studentIds);
      for (const p of profiles ?? []) {
        nameMap.set(
          p.student_id as string,
          formatDisplayName(
            (p.nickname as string | null) ?? null,
            (p.full_name as string | null) ?? null
          )
        );
      }
    }

    const entries = slice.map((r) => ({
      rank: r.rank,
      display_name: nameMap.get(r.student_id) ?? 'Student',
      score: r.score,
      correct: r.correct,
      wrong: r.wrong,
      submitted_at: r.submitted_at,
    }));

    return NextResponse.json(
      {
        title: test.title,
        page,
        pageSize,
        total,
        entries,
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
