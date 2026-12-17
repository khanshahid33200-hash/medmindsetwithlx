import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function GET(request: NextRequest) {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`pay_status:${student.studentId}`, 60, MT_RATE_LIMITS.paymentsStatus);

    const orderId = new URL(request.url).searchParams.get('order_id')?.trim();
    if (!orderId) {
      throw new MtApiError('VALIDATION_ERROR', 'Missing order_id.', 400);
    }

    const db = getMtServiceDb();
    const { data: order } = await db
      .from('mt_orders')
      .select('id, student_id, test_id, amount_paise, status, paid_at')
      .eq('id', orderId)
      .maybeSingle();

    if (!order || order.student_id !== student.studentId) {
      throw new MtApiError('NOT_FOUND', 'Order not found.', 404);
    }

    if (order.status === 'paid') {
      return NextResponse.json({ status: 'paid', order_id: order.id });
    }

    const appId = process.env.CASHFREE_APP_ID;
    const secretKey = process.env.CASHFREE_SECRET_KEY;
    const apiVersion = process.env.CASHFREE_API_VERSION || '2026-01-01';
    const baseUrl =
      process.env.CASHFREE_ENV === 'sandbox'
        ? 'https://sandbox.cashfree.com/pg'
        : 'https://api.cashfree.com/pg';

    if (order.status === 'pending' && appId && secretKey) {
      const cfRes = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}`, {
        headers: {
          'x-client-id': appId,
          'x-client-secret': secretKey,
          'x-api-version': apiVersion,
        },
        cache: 'no-store',
      });

      if (cfRes.ok) {
        const cfOrder = (await cfRes.json()) as {
          order_status?: string;
          order_amount?: number;
        };
        const cfStatus = String(cfOrder.order_status || '').toUpperCase();

        if (cfStatus === 'PAID') {
          const cfPaise = Math.round(Number(cfOrder.order_amount ?? 0) * 100);
          if (cfPaise === Number(order.amount_paise)) {
            const nowIso = new Date().toISOString();
            await db
              .from('mt_orders')
              .update({ status: 'paid', paid_at: nowIso })
              .eq('id', order.id)
              .neq('status', 'paid');

            await db.from('mt_access').upsert(
              {
                student_id: student.studentId,
                test_id: order.test_id as string,
                order_id: order.id as string,
                access_source: 'single',
                granted_at: nowIso,
              },
              { onConflict: 'student_id,test_id', ignoreDuplicates: true }
            );

            return NextResponse.json({ status: 'paid', order_id: order.id });
          }
        } else if (cfStatus === 'EXPIRED') {
          await db.from('mt_orders').update({ status: 'expired' }).eq('id', order.id);
          return NextResponse.json({ status: 'expired', order_id: order.id });
        }
      }
    }

    return NextResponse.json({ status: order.status, order_id: order.id });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
