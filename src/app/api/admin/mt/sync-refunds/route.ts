import { NextResponse } from 'next/server';
import { getMtServiceDb, requireAdmin, writeMtAuditLog } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function POST() {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin_sync_refunds:${admin.userId}`, 20, MT_RATE_LIMITS.admin, {
      skipDb: true,
    });

    const appId = process.env.CASHFREE_APP_ID;
    const secretKey = process.env.CASHFREE_SECRET_KEY;
    if (!appId || !secretKey) {
      throw new MtApiError(
        'CASHFREE_NOT_CONFIGURED',
        'Cashfree API keys are not configured on the server.',
        503
      );
    }

    const apiVersion = process.env.CASHFREE_API_VERSION || '2026-01-01';
    const baseUrl =
      process.env.CASHFREE_ENV === 'sandbox'
        ? 'https://sandbox.cashfree.com/pg'
        : 'https://api.cashfree.com/pg';

    const db = getMtServiceDb();
    const { data: orders, error } = await db
      .from('mt_orders')
      .select('id, student_id, test_id, amount_paise, refund_amount_paise, status')
      .in('status', ['paid', 'partially_refunded'])
      .like('id', 'mm_%')
      .order('created_at', { ascending: false })
      .limit(300);

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    const list = orders ?? [];
    let updated = 0;

    // Query Cashfree refunds endpoint in batches of 15
    for (let i = 0; i < list.length; i += 15) {
      const batch = list.slice(i, i + 15);
      await Promise.all(
        batch.map(async (ord) => {
          const orderId = ord.id as string;
          try {
            const res = await fetch(
              `${baseUrl}/orders/${encodeURIComponent(orderId)}/refunds`,
              {
                headers: {
                  'x-client-id': appId,
                  'x-client-secret': secretKey,
                  'x-api-version': apiVersion,
                },
                cache: 'no-store',
              }
            );
            if (!res.ok) return;
            const refunds = (await res.json()) as Array<{
              refund_status?: string;
              refund_amount?: number;
              processed_at?: string;
              created_at?: string;
            }>;
            if (!Array.isArray(refunds) || refunds.length === 0) return;

            const successRefunds = refunds.filter(
              (r) => String(r.refund_status || '').toUpperCase() === 'SUCCESS'
            );
            if (successRefunds.length === 0) return;

            const refundPaise = successRefunds.reduce(
              (sum, r) => sum + Math.max(0, Math.round(Number(r.refund_amount ?? 0) * 100)),
              0
            );
            if (refundPaise <= 0) return;

            const orderAmt = Number(ord.amount_paise ?? 1000);
            const isFullRefund = refundPaise >= orderAmt;
            const nextStatus = isFullRefund ? 'refunded' : 'partially_refunded';

            if (
              ord.status === nextStatus &&
              Number(ord.refund_amount_paise ?? 0) === refundPaise
            ) {
              return;
            }

            const latestRefAt =
              successRefunds[0]?.processed_at ||
              successRefunds[0]?.created_at ||
              new Date().toISOString();

            await db
              .from('mt_orders')
              .update({
                status: nextStatus,
                refund_amount_paise: refundPaise,
                refunded_at: latestRefAt,
              })
              .eq('id', orderId);

            if (isFullRefund && ord.student_id && ord.test_id) {
              await db
                .from('mt_access')
                .update({ revoked_at: new Date().toISOString() })
                .eq('student_id', ord.student_id as string)
                .eq('test_id', ord.test_id as string);
            }
            updated += 1;
          } catch {
            // Skip transient per-order errors so other orders still sync
          }
        })
      );
    }

    await writeMtAuditLog(admin.userId, 'sync_cashfree_refunds', 'mt_orders', 'batch', {
      checked: list.length,
      updated,
    });

    return NextResponse.json({
      ok: true,
      checked: list.length,
      updated,
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
