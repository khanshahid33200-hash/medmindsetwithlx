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
    await checkMtRateLimit(`result:${student.studentId}`, 60, MT_RATE_LIMITS.attemptResult, {
      skipDb: true,
    });

    const { id: attemptId } = await context.params;
    const db = getMtServiceDb();

    const { data: attemptRow } = await db
      .from('mt_attempts')
      .select(
        'id, student_id, test_id, attempt_no, status, ranked, started_at, expires_at, submitted_at, question_order, option_order, responses, key_version, score, correct, wrong, unattempted, accuracy'
      )
      .eq('id', attemptId)
      .maybeSingle();

    if (!attemptRow || attemptRow.student_id !== student.studentId) {
      throw new MtApiError('NOT_FOUND', 'Result not found.', 404);
    }

    let attempt = attemptRow;
    if (attempt.status === 'in_progress') {
      await db.rpc('mt_finalize_expired', { p_test_id: attempt.test_id });
      const { data: refreshed } = await db
        .from('mt_attempts')
        .select(
          'id, student_id, test_id, attempt_no, status, ranked, started_at, expires_at, submitted_at, question_order, option_order, responses, key_version, score, correct, wrong, unattempted, accuracy'
        )
        .eq('id', attemptId)
        .maybeSingle();

      if (!refreshed || refreshed.status === 'in_progress') {
        throw new MtApiError('ATTEMPT_IN_PROGRESS', 'This attempt is still in progress.', 409);
      }
      attempt = refreshed;
    }

    const { data: test } = await db
      .from('mt_tests')
      .select(
        'id, slug, title, marks_correct, marks_negative, ends_at, answers_release, key_version'
      )
      .eq('id', attempt.test_id)
      .maybeSingle();

    if (!test) {
      throw new MtApiError('NOT_FOUND', 'Mock test not found.', 404);
    }

    const orderIds = (attempt.question_order as string[]) ?? [];
    const { data: qRows } = await db
      .from('mt_questions')
      .select('id, subject, body, image_url, options, status')
      .in('id', orderIds);

    const activeCount = (qRows ?? []).filter((q) => q.status !== 'dropped').length;
    const maxMarks = Math.round(activeCount * Number(test.marks_correct) * 100) / 100;
    const score = Number(attempt.score ?? 0);
    const percentage = maxMarks > 0 ? Math.round((score / maxMarks) * 10000) / 100 : 0;

    let rank: number | null = null;
    let totalRanked = 0;
    if (attempt.ranked) {
      const { data: firstResults } = await db
        .from('mt_first_results')
        .select('student_id, score')
        .eq('test_id', attempt.test_id)
        .order('score', { ascending: false });

      const rankedList = computeCompetitionRanks(
        (firstResults ?? []).map((r) => ({
          student_id: r.student_id as string,
          score: Number(r.score),
        }))
      );
      totalRanked = rankedList.length;
      rank = rankedList.find((r) => r.student_id === student.studentId)?.rank ?? null;
    }

    const now = new Date();
    const endsAt = test.ends_at ? new Date(test.ends_at as string) : null;
    const reviewUnlocked =
      test.answers_release === 'after_submit' || !endsAt || now >= endsAt;

    let review: Array<{
      id: string;
      subject: string | null;
      body: string;
      image_url: string | null;
      options: Array<{ id: string; text: string }>;
      status: string;
      student_option: string | null;
      correct_option: string;
      explanation: string | null;
    }> | null = null;

    if (reviewUnlocked && orderIds.length > 0) {
      const { data: keyRows } = await db
        .from('mt_question_keys')
        .select('question_id, correct_option, explanation')
        .in('question_id', orderIds);

      const qById = new Map((qRows ?? []).map((q) => [q.id as string, q]));
      const keyById = new Map((keyRows ?? []).map((k) => [k.question_id as string, k]));
      const responses = (attempt.responses as Record<string, { o?: string | null }>) ?? {};

      review = orderIds
        .map((qid) => {
          const q = qById.get(qid);
          const k = keyById.get(qid);
          if (!q || !k) return null;
          return {
            id: qid,
            subject: (q.subject as string | null) ?? null,
            body: q.body as string,
            image_url: (q.image_url as string | null) ?? null,
            options: q.options as Array<{ id: string; text: string }>,
            status: q.status as string,
            student_option: responses[qid]?.o ?? null,
            correct_option: k.correct_option as string,
            explanation: (k.explanation as string | null) ?? null,
          };
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item));
    }

    return NextResponse.json(
      {
        attempt_id: attempt.id,
        attempt_no: attempt.attempt_no,
        test: {
          id: test.id,
          slug: test.slug,
          title: test.title,
          marks_correct: Number(test.marks_correct),
          marks_negative: Number(test.marks_negative),
          ends_at: test.ends_at,
          answers_release: test.answers_release,
        },
        status: attempt.status,
        ranked: attempt.ranked,
        score,
        max_marks: maxMarks,
        correct: Number(attempt.correct ?? 0),
        wrong: Number(attempt.wrong ?? 0),
        unattempted: Number(attempt.unattempted ?? 0),
        accuracy: Number(attempt.accuracy ?? 0),
        percentage,
        rank,
        total_ranked: totalRanked,
        submitted_at: attempt.submitted_at,
        review_unlocked: reviewUnlocked,
        review,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return handleMtRouteError(err);
  }
}
