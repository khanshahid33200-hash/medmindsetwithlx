import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

const deltaEntrySchema = z
  .object({
    o: z.enum(['a', 'b', 'c', 'd']).nullable().optional(),
    r: z.boolean().optional(),
    t: z.number().int().nonnegative(),
  })
  .strict();

const submitSchema = z
  .object({
    device_id: z.string().trim().min(4).max(100).optional(),
    delta: z.record(z.string().uuid(), deltaEntrySchema).optional(),
    tab_hidden_count: z.number().int().min(0).max(10000).optional(),
  })
  .strict();

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`submit:${student.studentId}`, 60, MT_RATE_LIMITS.attemptSubmit, {
      skipDb: true,
    });

    const { id: attemptId } = await context.params;
    const raw = await request.text();
    const body = raw ? submitSchema.parse(JSON.parse(raw)) : {};

    const db = getMtServiceDb();
    const { data: attempt } = await db
      .from('mt_attempts')
      .select('id, student_id')
      .eq('id', attemptId)
      .maybeSingle();

    if (!attempt || attempt.student_id !== student.studentId) {
      throw new MtApiError('NOT_FOUND', 'Attempt not found.', 404);
    }

    const { data: finalized, error } = await db.rpc('mt_finalize_attempt', {
      p_attempt_id: attemptId,
      p_called_from_submit: true,
      p_final_delta: body.delta ?? null,
      p_tab_hidden_count: body.tab_hidden_count ?? null,
    });

    if (error || !finalized) {
      throw new MtApiError('DB_ERROR', error?.message || 'Could not submit attempt.', 500);
    }

    return NextResponse.json({
      attempt_id: finalized.id,
      status: finalized.status,
      ranked: finalized.ranked,
      score: Number(finalized.score ?? 0),
      correct: Number(finalized.correct ?? 0),
      wrong: Number(finalized.wrong ?? 0),
      unattempted: Number(finalized.unattempted ?? 0),
      accuracy: Number(finalized.accuracy ?? 0),
      submitted_at: finalized.submitted_at,
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
