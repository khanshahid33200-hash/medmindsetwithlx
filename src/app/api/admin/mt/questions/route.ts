import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireAdmin, writeMtAuditLog } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

const optionSchema = z.object({
  id: z.enum(['a', 'b', 'c', 'd']),
  text: z.string().trim().min(1).max(500),
});

const createQuestionSchema = z
  .object({
    test_id: z.string().uuid(),
    subject: z.string().trim().max(80).optional().default(''),
    body: z.string().trim().min(1).max(2000),
    image_url: z.string().trim().max(500).nullable().optional().default(null),
    options: z.array(optionSchema).length(4),
    correct_option: z.enum(['a', 'b', 'c', 'd']),
    explanation: z.string().trim().max(5000).optional().default(''),
    status: z.enum(['active', 'bonus', 'dropped']).default('active'),
  })
  .strict();

const updateQuestionSchema = z
  .object({
    id: z.string().uuid(),
    subject: z.string().trim().max(80).nullable().optional(),
    body: z.string().trim().min(1).max(2000).optional(),
    image_url: z.string().trim().max(500).nullable().optional(),
    options: z.array(optionSchema).length(4).optional(),
    correct_option: z.enum(['a', 'b', 'c', 'd']).optional(),
    explanation: z.string().trim().max(5000).nullable().optional(),
    status: z.enum(['active', 'bonus', 'dropped']).optional(),
  })
  .strict();

const deleteQuestionSchema = z
  .object({
    id: z.string().uuid(),
  })
  .strict();

async function hasTestAttempts(testId: string): Promise<boolean> {
  const db = getMtServiceDb();
  const { count } = await db
    .from('mt_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('test_id', testId);
  return (count ?? 0) > 0;
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin);

    const input = createQuestionSchema.parse(await request.json());
    const db = getMtServiceDb();

    if (await hasTestAttempts(input.test_id)) {
      throw new MtApiError(
        'ATTEMPTS_EXIST',
        'Cannot add new questions after students have started attempts.',
        409
      );
    }

    const { data: maxRow } = await db
      .from('mt_questions')
      .select('position')
      .eq('test_id', input.test_id)
      .order('position', { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextPos = Number(maxRow?.position ?? 0) + 1;

    const { data: question, error: qErr } = await db
      .from('mt_questions')
      .insert({
        test_id: input.test_id,
        position: nextPos,
        subject: input.subject || null,
        body: input.body,
        image_url: input.image_url || null,
        options: input.options,
        status: input.status,
      })
      .select('id, test_id, position, subject, body, image_url, options, status')
      .single();

    if (qErr || !question) {
      throw new MtApiError('DB_ERROR', qErr?.message || 'Could not create question.', 500);
    }

    const { error: kErr } = await db.from('mt_question_keys').insert({
      question_id: question.id,
      correct_option: input.correct_option,
      explanation: input.explanation || null,
    });

    if (kErr) {
      await db.from('mt_questions').delete().eq('id', question.id);
      throw new MtApiError('DB_ERROR', kErr.message, 500);
    }

    await writeMtAuditLog(admin.userId, 'create_question', 'mt_questions', question.id as string, {
      test_id: input.test_id,
      position: nextPos,
    });

    return NextResponse.json(
      {
        question: {
          ...question,
          correct_option: input.correct_option,
          explanation: input.explanation,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleMtRouteError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin);

    const input = updateQuestionSchema.parse(await request.json());
    const db = getMtServiceDb();

    const { data: existing } = await db
      .from('mt_questions')
      .select('id, test_id')
      .eq('id', input.id)
      .maybeSingle();

    if (!existing) {
      throw new MtApiError('NOT_FOUND', 'Question not found.', 404);
    }

    const attemptsExist = await hasTestAttempts(existing.test_id as string);
    if (
      attemptsExist &&
      (input.body !== undefined ||
        input.options !== undefined ||
        input.image_url !== undefined ||
        input.subject !== undefined)
    ) {
      throw new MtApiError(
        'ATTEMPTS_EXIST',
        'Question text, options, subject, and image cannot be edited after the first attempt exists. Only answer key, status, and explanation can change.',
        409
      );
    }

    const questionPatch: Record<string, unknown> = {};
    if (input.subject !== undefined) questionPatch.subject = input.subject || null;
    if (input.body !== undefined) questionPatch.body = input.body;
    if (input.image_url !== undefined) questionPatch.image_url = input.image_url || null;
    if (input.options !== undefined) questionPatch.options = input.options;
    if (input.status !== undefined) questionPatch.status = input.status;

    if (Object.keys(questionPatch).length > 0) {
      const { error: qErr } = await db
        .from('mt_questions')
        .update(questionPatch)
        .eq('id', input.id);
      if (qErr) throw new MtApiError('DB_ERROR', qErr.message, 500);
    }

    const keyPatch: Record<string, unknown> = {};
    if (input.correct_option !== undefined) keyPatch.correct_option = input.correct_option;
    if (input.explanation !== undefined) keyPatch.explanation = input.explanation || null;

    if (Object.keys(keyPatch).length > 0) {
      const { error: kErr } = await db
        .from('mt_question_keys')
        .update(keyPatch)
        .eq('question_id', input.id);
      if (kErr) throw new MtApiError('DB_ERROR', kErr.message, 500);
    }

    await writeMtAuditLog(admin.userId, 'update_question', 'mt_questions', input.id, {
      test_id: existing.test_id,
      fields: Object.keys({ ...questionPatch, ...keyPatch }),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleMtRouteError(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin);

    const input = deleteQuestionSchema.parse(await request.json());
    const db = getMtServiceDb();

    const { data: existing } = await db
      .from('mt_questions')
      .select('id, test_id')
      .eq('id', input.id)
      .maybeSingle();

    if (!existing) {
      throw new MtApiError('NOT_FOUND', 'Question not found.', 404);
    }

    if (await hasTestAttempts(existing.test_id as string)) {
      throw new MtApiError(
        'ATTEMPTS_EXIST',
        'Cannot delete questions after the first student attempt exists.',
        409
      );
    }

    const { error } = await db.from('mt_questions').delete().eq('id', input.id);
    if (error) throw new MtApiError('DB_ERROR', error.message, 500);

    await writeMtAuditLog(admin.userId, 'delete_question', 'mt_questions', input.id, {
      test_id: existing.test_id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
