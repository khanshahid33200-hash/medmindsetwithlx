import { NextResponse } from 'next/server';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { handleMtRouteError } from '@/lib/mt/errors';

export async function GET() {
  try {
    const student = await requireStudent();
    const db = getMtServiceDb();

    const [
      { data: profile },
      { data: tests },
      { data: accessRows },
      { data: attempts },
      { data: firstResults },
      { data: orders },
    ] = await Promise.all([
      db
        .from('mt_student_profiles')
        .select('student_id, email, full_name, avatar_url, nickname, phone')
        .eq('student_id', student.studentId)
        .maybeSingle(),
      db
        .from('mt_tests')
        .select(
          'id, slug, title, category, subject, description, duration_min, marks_correct, marks_negative, price_paise, status, starts_at, ends_at'
        )
        .in('status', ['published', 'closed'])
        .order('created_at', { ascending: false })
        .limit(50),
      db
        .from('mt_access')
        .select('test_id, granted_at, revoked_at')
        .eq('student_id', student.studentId),
      db
        .from('mt_attempts')
        .select(
          'id, test_id, attempt_no, status, ranked, started_at, expires_at, submitted_at, score, correct, wrong, unattempted, accuracy'
        )
        .eq('student_id', student.studentId)
        .order('started_at', { ascending: false })
        .limit(100),
      db
        .from('mt_first_results')
        .select('test_id, score')
        .eq('student_id', student.studentId),
      db
        .from('mt_orders')
        .select('id, test_id, amount_paise, status, payment_method, paid_at, created_at')
        .eq('student_id', student.studentId)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    const testIds = (tests ?? []).map((t) => t.id as string);
    const qCounts = new Map<string, number>();
    if (testIds.length > 0) {
      const { data: qRows } = await db.from('mt_questions').select('test_id').in('test_id', testIds);
      for (const r of qRows ?? []) {
        const tid = r.test_id as string;
        qCounts.set(tid, (qCounts.get(tid) ?? 0) + 1);
      }
    }

    const ownedSet = new Set(
      (accessRows ?? []).filter((a) => a.revoked_at === null).map((a) => a.test_id as string)
    );
    const officialMap = new Map(
      (firstResults ?? []).map((r) => [r.test_id as string, Number(r.score)])
    );
    const testMap = new Map((tests ?? []).map((t) => [t.id as string, t]));

    const availableTests = (tests ?? [])
      .filter((t) => t.status === 'published')
      .map((t) => ({
        ...t,
        marks_correct: Number(t.marks_correct),
        marks_negative: Number(t.marks_negative),
        question_count: qCounts.get(t.id as string) ?? 0,
        owned: t.price_paise === 0 || ownedSet.has(t.id as string),
      }));

    // Active (in_progress & not expired) attempt for resume banner
    const nowMs = Date.now();
    const activeAttemptRow = (attempts ?? []).find(
      (a) =>
        a.status === 'in_progress' &&
        new Date(a.expires_at as string).getTime() + 15000 > nowMs
    );
    const activeTest = activeAttemptRow ? testMap.get(activeAttemptRow.test_id as string) : null;
    const activeAttempt =
      activeAttemptRow && activeTest
        ? {
            attempt_id: activeAttemptRow.id as string,
            test_slug: activeTest.slug as string,
            test_title: activeTest.title as string,
            expires_at: activeAttemptRow.expires_at as string,
          }
        : null;

    const latestFinalRow = (attempts ?? []).find((a) => a.status !== 'in_progress');
    const latestFinalTest = latestFinalRow ? testMap.get(latestFinalRow.test_id as string) : null;
    const latestResult =
      latestFinalRow && latestFinalTest
        ? {
            attempt_id: latestFinalRow.id as string,
            test_slug: latestFinalTest.slug as string,
            test_title: latestFinalTest.title as string,
            score: Number(latestFinalRow.score ?? 0),
            accuracy: Number(latestFinalRow.accuracy ?? 0),
            ranked: Boolean(latestFinalRow.ranked),
          }
        : null;

    // My Tests summary
    const myTests = (tests ?? [])
      .filter((t) => ownedSet.has(t.id as string) || (attempts ?? []).some((a) => a.test_id === t.id))
      .map((t) => {
        const testAttempts = (attempts ?? []).filter((a) => a.test_id === t.id);
        const scores = testAttempts
          .filter((a) => a.status !== 'in_progress' && a.score !== null)
          .map((a) => Number(a.score));
        return {
          id: t.id as string,
          slug: t.slug as string,
          title: t.title as string,
          question_count: qCounts.get(t.id as string) ?? 0,
          duration_min: Number(t.duration_min),
          attempts_count: testAttempts.length,
          best_score: scores.length > 0 ? Math.max(...scores) : null,
          official_score: officialMap.get(t.id as string) ?? null,
        };
      });

    const enrichedOrders = (orders ?? []).map((o) => ({
      ...o,
      test_title: (testMap.get(o.test_id as string)?.title as string | undefined) ?? 'Mock Test',
    }));

    return NextResponse.json(
      {
        profile: profile ?? {
          student_id: student.studentId,
          email: student.email,
          full_name: student.fullName,
          avatar_url: student.avatarUrl,
          nickname: null,
          phone: null,
        },
        activeAttempt,
        latestResult,
        availableTests,
        myTests,
        orders: enrichedOrders,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return handleMtRouteError(err);
  }
}
