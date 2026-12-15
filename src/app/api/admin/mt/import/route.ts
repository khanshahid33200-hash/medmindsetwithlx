import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireAdmin } from '@/lib/mt/auth';
import { MAX_CSV_BYTES, validateAndParseQuestionsCsv } from '@/lib/mt/csv';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

const importSchema = z
  .object({
    test_id: z.string().uuid(),
    mode: z.enum(['dry_run', 'commit']),
    csv: z.string().min(1).max(MAX_CSV_BYTES),
  })
  .strict();

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`csv:${admin.userId}`, 60, MT_RATE_LIMITS.csvImportExport);

    const body = importSchema.parse(await request.json());
    const db = getMtServiceDb();

    const { data: test } = await db
      .from('mt_tests')
      .select('id, status')
      .eq('id', body.test_id)
      .maybeSingle();

    if (!test) {
      throw new MtApiError('NOT_FOUND', 'Mock test not found.', 404);
    }

    const { count: attemptCount } = await db
      .from('mt_attempts')
      .select('id', { count: 'exact', head: true })
      .eq('test_id', body.test_id);

    if (test.status !== 'draft' && (attemptCount ?? 0) > 0) {
      throw new MtApiError(
        'IMPORT_LOCKED',
        'CSV import is allowed only while the test is a draft or has no student attempts.',
        409
      );
    }

    const dryRun = validateAndParseQuestionsCsv(body.csv);

    if (body.mode === 'dry_run') {
      return NextResponse.json({
        mode: 'dry_run',
        totalRows: dryRun.totalRows,
        validCount: dryRun.validCount,
        errors: dryRun.errors,
        warnings: dryRun.warnings,
      });
    }

    if (dryRun.errors.length > 0 || dryRun.validRows.length === 0) {
      throw new MtApiError(
        'CSV_VALIDATION_FAILED',
        `Fix ${dryRun.errors.length} CSV validation error(s) before committing.`,
        400
      );
    }

    const payloadRows = dryRun.validRows.map((r) => ({
      body: r.body,
      options: r.options,
      correct_option: r.correct_option,
      explanation: r.explanation,
      subject: r.subject,
      image_url: r.image_url,
    }));

    const { data: insertedCount, error: rpcErr } = await db.rpc('mt_import_questions_tx', {
      p_test_id: body.test_id,
      p_admin_id: admin.userId,
      p_rows: payloadRows,
    });

    if (rpcErr) {
      throw new MtApiError('IMPORT_FAILED', rpcErr.message, 400);
    }

    return NextResponse.json({
      mode: 'commit',
      inserted: Number(insertedCount ?? dryRun.validRows.length),
      warnings: dryRun.warnings,
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
