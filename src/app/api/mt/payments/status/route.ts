import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { verifyAndSyncCashfreeOrder } from '@/lib/mt/payments';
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
      .select('id, student_id, test_id, bundle_id, purchase_type, amount_paise, status')
      .eq('id', orderId)
      .maybeSingle();

    if (!order || order.student_id !== student.studentId) {
      throw new MtApiError('NOT_FOUND', 'Order not found.', 404);
    }

    const finalStatus = await verifyAndSyncCashfreeOrder({
      id: order.id as string,
      student_id: order.student_id as string,
      test_id: order.test_id as string,
      bundle_id: (order.bundle_id as string | null) ?? null,
      purchase_type: (order.purchase_type as string | null) ?? null,
      amount_paise: Number(order.amount_paise),
      status: String(order.status),
    });

    return NextResponse.json({
      status: finalStatus,
      order_id: order.id,
      test_id: order.test_id,
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
