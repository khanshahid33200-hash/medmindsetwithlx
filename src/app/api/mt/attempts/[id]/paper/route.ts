import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`paper:${student.studentId}`, 60, MT_RATE_LIMITS.attemptPaper, {
      skipDb: true,
    });

    const { id: attemptId } = await context.params;
    const db = getMtServiceDb();

    const { data: attempt } = await db
      .from('mt_attempts')
      .select('id, student_id, test_id, status, question_order, option_order, expires_at')
      .eq('id', attemptId)
      .maybeSingle();

    // Return 404 (not 403) for other users' attempts to prevent probing
    if (!attempt || attempt.student_id !== student.studentId) {
      throw new MtApiError('NOT_FOUND', 'Attempt not found.', 404);
    }

    if (attempt.status !== 'in_progress') {
      throw new MtApiError('ATTEMPT_FINALIZED', 'This attempt has already been submitted.', 409);
    }

    const orderIds = (attempt.question_order as string[]) ?? [];
    if (orderIds.length === 0) {
      return NextResponse.json({ questions: [] });
    }

    // Explicit column list: public question fields only
    const { data: rows, error } = await db
      .from('mt_questions')
      .select('id, subject, body, image_url, options, status')
      .in('id', orderIds);

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    const byId = new Map((rows ?? []).map((r) => [r.id as string, r]));
    const optOrderMap = (attempt.option_order as Record<string, string[]> | null) ?? null;

    const ordered = orderIds
      .map((qid) => {
        const q = byId.get(qid);
        if (!q) return null;
        let opts = q.options as Array<{ id: string; text: string }>;
        if (optOrderMap && Array.isArray(optOrderMap[qid])) {
          const optById = new Map(opts.map((o) => [o.id, o]));
          opts = optOrderMap[qid]
            .map((oid) => optById.get(oid))
            .filter((o): o is { id: string; text: string } => Boolean(o));
        }
        return {
          id: q.id as string,
          subject: (q.subject as string | null) ?? null,
          body: q.body as string,
          image_url: (q.image_url as string | null) ?? null,
          options: opts,
          status: q.status as string,
        };
      })
      .filter((q): q is NonNullable<typeof q> => Boolean(q));

    return NextResponse.json(
      {
        attempt_id: attempt.id,
        expires_at: attempt.expires_at,
        server_time: new Date().toISOString(),
        questions: ordered,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return handleMtRouteError(err);
  }
}
