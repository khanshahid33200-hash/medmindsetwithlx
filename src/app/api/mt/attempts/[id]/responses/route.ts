import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

const MAX_BODY_BYTES = 64 * 1024;

const deltaEntrySchema = z
  .object({
    o: z.enum(['a', 'b', 'c', 'd']).nullable().optional(),
    r: z.boolean().optional(),
    t: z.number().int().nonnegative(),
  })
  .strict();

const syncSchema = z
  .object({
    seq: z.number().int().nonnegative(),
    device_id: z.string().trim().min(4).max(100),
    delta: z.record(z.string().uuid(), deltaEntrySchema).default({}),
    current_index: z.number().int().min(0).max(1000).default(0),
    tab_hidden_count: z.number().int().min(0).max(10000).default(0),
  })
  .strict();

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`sync:${student.studentId}`, 60, MT_RATE_LIMITS.attemptSync, {
      skipDb: true,
    });

    const rawText = await request.text();
    if (Buffer.byteLength(rawText, 'utf8') > MAX_BODY_BYTES) {
      throw new MtApiError('PAYLOAD_TOO_LARGE', 'Request body exceeds 64 KB limit.', 413);
    }

    const body = syncSchema.parse(JSON.parse(rawText));
    const { id: attemptId } = await context.params;
    const db = getMtServiceDb();

    const { data, error } = await db.rpc('mt_merge_responses', {
      p_attempt_id: attemptId,
      p_student_id: student.studentId,
      p_device_id: body.device_id,
      p_seq: body.seq,
      p_delta: body.delta,
      p_current_index: body.current_index,
      p_tab_hidden_count: body.tab_hidden_count,
    });

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || row.code === 'NOT_FOUND') {
      throw new MtApiError('NOT_FOUND', 'Attempt not found.', 404);
    }
    if (row.code === 'DEVICE_MISMATCH') {
      throw new MtApiError(
        'DEVICE_MISMATCH',
        'Attempt is active on another device.',
        409
      );
    }
    if (row.code === 'ALREADY_FINALIZED' || row.code === 'EXPIRED') {
      throw new MtApiError(
        row.code,
        'Attempt has expired or already been submitted.',
        409
      );
    }

    return NextResponse.json({
      server_time: row.server_time,
      expires_at: row.expires_at,
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
