import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

const startSchema = z
  .object({
    test_id: z.string().uuid(),
    device_id: z.string().trim().min(4).max(100),
    takeover: z.boolean().optional().default(false),
  })
  .strict();

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function POST(request: NextRequest) {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`start:${student.studentId}`, 60, MT_RATE_LIMITS.attemptStart, {
      skipDb: true,
    });

    const body = startSchema.parse(await request.json());
    const db = getMtServiceDb();

    const { data: test } = await db
      .from('mt_tests')
      .select(
        'id, duration_min, price_paise, status, starts_at, ends_at, practice_after_close, shuffle_questions, shuffle_options'
      )
      .eq('id', body.test_id)
      .maybeSingle();

    if (!test || test.status === 'draft') {
      throw new MtApiError('NOT_FOUND', 'Mock test not found.', 404);
    }

    if (test.status === 'closed' && !test.practice_after_close) {
      throw new MtApiError('TEST_CLOSED', 'This mock test is now closed.', 403);
    }

    const now = new Date();
    if (test.starts_at && now < new Date(test.starts_at as string)) {
      throw new MtApiError('TEST_NOT_STARTED', 'This mock test has not started yet.', 403);
    }

    if (test.price_paise > 0) {
      const { data: access } = await db
        .from('mt_access')
        .select('revoked_at')
        .eq('student_id', student.studentId)
        .eq('test_id', body.test_id)
        .maybeSingle();

      if (!access || access.revoked_at !== null) {
        throw new MtApiError('ACCESS_REQUIRED', 'Please purchase this mock test to start.', 403);
      }
    }

    // Lazy finalize any expired attempts first
    await db.rpc('mt_finalize_expired', { p_test_id: body.test_id });

    // Check if an active non-expired attempt exists
    const { data: active } = await db
      .from('mt_attempts')
      .select('id, expires_at, current_index, responses, device_id')
      .eq('student_id', student.studentId)
      .eq('test_id', body.test_id)
      .eq('status', 'in_progress')
      .maybeSingle();

    if (active) {
      if (
        active.device_id &&
        active.device_id !== body.device_id &&
        !body.takeover
      ) {
        throw new MtApiError(
          'DEVICE_MISMATCH',
          'This attempt is active on another device or tab. Click "Continue here" to resume on this device.',
          409
        );
      }

      if (body.takeover && active.device_id !== body.device_id) {
        await db
          .from('mt_attempts')
          .update({ device_id: body.device_id })
          .eq('id', active.id);
      }

      return NextResponse.json({
        attempt_id: active.id,
        server_time: new Date().toISOString(),
        expires_at: active.expires_at,
        current_index: active.current_index ?? 0,
        responses: active.responses ?? {},
        resumed: true,
      });
    }

    // Create new attempt
    const [{ data: prevAttempts }, { data: qRows }] = await Promise.all([
      db
        .from('mt_attempts')
        .select('attempt_no')
        .eq('student_id', student.studentId)
        .eq('test_id', body.test_id)
        .order('attempt_no', { ascending: false })
        .limit(1),
      db
        .from('mt_questions')
        .select('id')
        .eq('test_id', body.test_id)
        .order('position', { ascending: true }),
    ]);

    if (!qRows || qRows.length === 0) {
      throw new MtApiError('NO_QUESTIONS', 'This test has no questions yet.', 400);
    }

    const prevMax = Number(prevAttempts?.[0]?.attempt_no ?? 0);
    const attemptNo = prevMax + 1;
    const rawIds = qRows.map((q) => q.id as string);
    const questionOrder = test.shuffle_questions ? shuffleArray(rawIds) : rawIds;

    let optionOrder: Record<string, string[]> | null = null;
    if (test.shuffle_options) {
      optionOrder = {};
      for (const qid of questionOrder) {
        optionOrder[qid] = shuffleArray(['a', 'b', 'c', 'd']);
      }
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + Number(test.duration_min) * 60 * 1000);
    const insideWindow = !test.ends_at || startedAt <= new Date(test.ends_at as string);
    const ranked = attemptNo === 1 && insideWindow && test.status === 'published';

    const { data: inserted, error: insErr } = await db
      .from('mt_attempts')
      .insert({
        student_id: student.studentId,
        test_id: body.test_id,
        attempt_no: attemptNo,
        status: 'in_progress',
        ranked,
        started_at: startedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        question_order: questionOrder,
        option_order: optionOrder,
        responses: {},
        current_index: 0,
        device_id: body.device_id,
      })
      .select('id, expires_at, current_index, responses')
      .single();

    if (insErr) {
      // Handle unique partial index race (mt_one_active) by returning existing attempt
      if (insErr.code === '23505') {
        const { data: raced } = await db
          .from('mt_attempts')
          .select('id, expires_at, current_index, responses')
          .eq('student_id', student.studentId)
          .eq('test_id', body.test_id)
          .eq('status', 'in_progress')
          .maybeSingle();

        if (raced) {
          return NextResponse.json({
            attempt_id: raced.id,
            server_time: new Date().toISOString(),
            expires_at: raced.expires_at,
            current_index: raced.current_index ?? 0,
            responses: raced.responses ?? {},
            resumed: true,
          });
        }
      }
      throw new MtApiError('DB_ERROR', insErr.message, 500);
    }

    return NextResponse.json(
      {
        attempt_id: inserted.id,
        server_time: startedAt.toISOString(),
        expires_at: inserted.expires_at,
        current_index: 0,
        responses: {},
        resumed: false,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleMtRouteError(err);
  }
}
