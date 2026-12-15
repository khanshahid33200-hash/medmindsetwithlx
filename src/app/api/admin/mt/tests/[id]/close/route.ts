import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireAdmin, writeMtAuditLog } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin);

    const { id } = await context.params;
    const db = getMtServiceDb();

    const { data: updated, error } = await db
      .from('mt_tests')
      .update({ status: 'closed' })
      .eq('id', id)
      .select('id, slug, title, status')
      .maybeSingle();

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }
    if (!updated) {
      throw new MtApiError('NOT_FOUND', 'Mock test not found.', 404);
    }

    await writeMtAuditLog(admin.userId, 'close_test', 'mt_tests', id, {});

    return NextResponse.json({ test: updated });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
