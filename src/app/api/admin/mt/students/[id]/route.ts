import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireAdmin } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin_student_detail:${admin.userId}`, 60, MT_RATE_LIMITS.admin, {
      skipDb: true,
    });

    const { id: studentId } = await context.params;
    const db = getMtServiceDb();

    const [profileRes, authRes, ordersRes, accessRes, attemptsRes, testsRes] = await Promise.all([
      db
        .from('mt_student_profiles')
        .select('*')
        .eq('student_id', studentId)
        .maybeSingle(),
      db.auth.admin.getUserById(studentId),
      db
        .from('mt_orders')
        .select(
          'id, test_id, amount_paise, refund_amount_paise, status, payment_gateway, cf_order_id, cf_payment_id, paid_at, refunded_at, created_at'
        )
        .eq('student_id', studentId)
        .order('created_at', { ascending: false })
        .limit(100),
      db
        .from('mt_access')
        .select('id, test_id, order_id, granted_at, revoked_at')
        .eq('student_id', studentId)
        .order('granted_at', { ascending: false })
        .limit(100),
      db
        .from('mt_attempts')
        .select(
          'id, test_id, attempt_no, status, ranked, score, correct, wrong, unattempted, accuracy, tab_switches, fullscreen_exits, started_at, submitted_at'
        )
        .eq('student_id', studentId)
        .order('started_at', { ascending: false })
        .limit(100),
      db.from('mt_tests').select('id, title, slug, price_paise, status').limit(200),
    ]);

    if (profileRes.error) {
      throw new MtApiError('DB_ERROR', profileRes.error.message, 500);
    }
    if (!profileRes.data) {
      throw new MtApiError('NOT_FOUND', 'Student profile not found.', 404);
    }

    const testMap = new Map(
      (testsRes.data ?? []).map((t) => [
        t.id as string,
        {
          title: (t.title as string) || 'Mock Test',
          slug: (t.slug as string) || '',
        },
      ])
    );

    const bannedUntil = (authRes?.data?.user as { banned_until?: string | null } | undefined)
      ?.banned_until;
    const isBlocked = Boolean(bannedUntil && new Date(bannedUntil).getTime() > Date.now());

    return NextResponse.json({
      profile: {
        ...profileRes.data,
        is_blocked: isBlocked,
        last_sign_in_at: authRes?.data?.user?.last_sign_in_at ?? null,
      },
      orders: (ordersRes.data ?? []).map((o) => ({
        ...o,
        test_title: testMap.get(o.test_id as string)?.title || 'Mock Test',
      })),
      access: (accessRes.data ?? []).map((a) => ({
        ...a,
        test_title: testMap.get(a.test_id as string)?.title || 'Mock Test',
      })),
      attempts: (attemptsRes.data ?? []).map((a) => ({
        ...a,
        test_title: testMap.get(a.test_id as string)?.title || 'Mock Test',
      })),
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
