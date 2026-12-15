import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireAdmin, writeMtAuditLog } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

const createTestSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase letters, numbers, and hyphens.'),
    category: z.string().trim().max(80).optional().default(''),
    subject: z.string().trim().max(80).optional().default(''),
    description: z.string().trim().max(2000).optional().default(''),
    instructions: z.string().trim().max(4000).optional().default(''),
    duration_min: z.number().int().min(1).max(300).default(120),
    marks_correct: z.number().positive().max(100).default(1),
    marks_negative: z.number().min(0).max(100).default(0.25),
    price_paise: z.number().int().min(0).max(1000000).default(1000),
    starts_at: z.string().datetime().nullable().optional().default(null),
    ends_at: z.string().datetime().nullable().optional().default(null),
    answers_release: z.enum(['after_submit', 'after_window']).default('after_window'),
    practice_after_close: z.boolean().default(false),
    light_deterrents: z.boolean().default(true),
    shuffle_questions: z.boolean().default(false),
    shuffle_options: z.boolean().default(false),
  })
  .strict();

export async function GET() {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin);
    const db = getMtServiceDb();

    const { data: tests, error } = await db
      .from('mt_tests')
      .select(
        'id, slug, title, category, subject, duration_min, marks_correct, marks_negative, price_paise, status, starts_at, ends_at, answers_release, practice_after_close, light_deterrents, shuffle_questions, shuffle_options, key_version, created_at, updated_at'
      )
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    const testIds = (tests ?? []).map((t) => t.id as string);
    const qCounts = new Map<string, number>();
    const aCounts = new Map<string, number>();

    if (testIds.length > 0) {
      const [{ data: qRows }, { data: aRows }] = await Promise.all([
        db.from('mt_questions').select('test_id').in('test_id', testIds),
        db.from('mt_attempts').select('test_id').in('test_id', testIds),
      ]);
      for (const r of qRows ?? []) {
        const tid = r.test_id as string;
        qCounts.set(tid, (qCounts.get(tid) ?? 0) + 1);
      }
      for (const r of aRows ?? []) {
        const tid = r.test_id as string;
        aCounts.set(tid, (aCounts.get(tid) ?? 0) + 1);
      }
    }

    const enriched = (tests ?? []).map((t) => ({
      ...t,
      marks_correct: Number(t.marks_correct),
      marks_negative: Number(t.marks_negative),
      question_count: qCounts.get(t.id as string) ?? 0,
      attempt_count: aCounts.get(t.id as string) ?? 0,
    }));

    return NextResponse.json({ tests: enriched });
  } catch (err) {
    return handleMtRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin);

    const body = createTestSchema.parse(await request.json());

    if (body.starts_at && body.ends_at && new Date(body.ends_at) <= new Date(body.starts_at)) {
      throw new MtApiError('INVALID_WINDOW', 'End time must be after start time.', 400);
    }

    const db = getMtServiceDb();
    const { data, error } = await db
      .from('mt_tests')
      .insert({
        ...body,
        status: 'draft',
        created_by: admin.userId,
      })
      .select('id, slug, title, status')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new MtApiError('DUPLICATE_SLUG', 'A mock test with this slug already exists.', 409);
      }
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    await writeMtAuditLog(admin.userId, 'create_test', 'mt_tests', data.id as string, {
      slug: data.slug,
      title: data.title,
    });

    return NextResponse.json({ test: data }, { status: 201 });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
