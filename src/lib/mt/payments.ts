import { getMtServiceDb } from '@/lib/mt/auth';

export async function grantStudentTestAccess(params: {
  studentId: string;
  testId: string;
  orderId?: string | null;
  bundleId?: string | null;
  accessSource?: 'single' | 'bundle' | 'admin';
}) {
  const db = getMtServiceDb();
  const nowIso = new Date().toISOString();

  const { error } = await db.from('mt_access').upsert(
    {
      student_id: params.studentId,
      test_id: params.testId,
      order_id: params.orderId ?? null,
      bundle_id: params.bundleId ?? null,
      access_source: params.accessSource ?? 'single',
      granted_at: nowIso,
      revoked_at: null,
    },
    { onConflict: 'student_id,test_id' }
  );

  // Fallback if migration 013 (access_source / bundle_id) has not been applied yet
  if (error) {
    const { error: fallbackErr } = await db.from('mt_access').upsert(
      {
        student_id: params.studentId,
        test_id: params.testId,
        order_id: params.orderId ?? null,
        granted_at: nowIso,
        revoked_at: null,
      },
      { onConflict: 'student_id,test_id' }
    );
    if (fallbackErr) {
      throw new Error(`Failed to grant mt_access: ${fallbackErr.message}`);
    }
  }
}

export async function grantStudentOrderAccess(params: {
  studentId: string;
  testId: string;
  bundleId?: string | null;
  purchaseType?: string | null;
  orderId?: string | null;
  accessSource?: 'single' | 'bundle' | 'admin';
}) {
  if (params.purchaseType === 'bundle' && params.bundleId) {
    const db = getMtServiceDb();
    const { data: bundleTests } = await db
      .from('mt_bundle_tests')
      .select('test_id')
      .eq('bundle_id', params.bundleId);

    const testIds = Array.from(
      new Set((bundleTests ?? []).map((row) => row.test_id as string).filter(Boolean))
    );
    if (testIds.length > 0) {
      const nowIso = new Date().toISOString();
      const source = params.accessSource ?? 'bundle';
      const { error } = await db.from('mt_access').upsert(
        testIds.map((tid) => ({
          student_id: params.studentId,
          test_id: tid,
          order_id: params.orderId ?? null,
          bundle_id: params.bundleId ?? null,
          access_source: source,
          granted_at: nowIso,
          revoked_at: null,
        })),
        { onConflict: 'student_id,test_id' }
      );
      if (error) {
        const { error: fallbackErr } = await db.from('mt_access').upsert(
          testIds.map((tid) => ({
            student_id: params.studentId,
            test_id: tid,
            order_id: params.orderId ?? null,
            granted_at: nowIso,
            revoked_at: null,
          })),
          { onConflict: 'student_id,test_id' }
        );
        if (fallbackErr) {
          throw new Error(`Failed to grant bundle mt_access: ${fallbackErr.message}`);
        }
      }
      return;
    }
  }

  await grantStudentTestAccess({
    studentId: params.studentId,
    testId: params.testId,
    orderId: params.orderId ?? null,
    accessSource: params.accessSource ?? 'single',
  });
}

export async function verifyAndSyncCashfreeOrder(order: {
  id: string;
  student_id: string;
  test_id: string;
  bundle_id?: string | null;
  purchase_type?: string | null;
  amount_paise: number;
  status: string;
}): Promise<'paid' | 'pending' | 'failed' | 'expired'> {
  if (order.status === 'paid') {
    await grantStudentOrderAccess({
      studentId: order.student_id,
      testId: order.test_id,
      bundleId: order.bundle_id,
      purchaseType: order.purchase_type,
      orderId: order.id,
    });
    return 'paid';
  }

  const appId = process.env.CASHFREE_APP_ID;
  const secretKey = process.env.CASHFREE_SECRET_KEY;
  if (!appId || !secretKey) {
    return order.status === 'expired' ? 'expired' : order.status === 'failed' ? 'failed' : 'pending';
  }

  const apiVersion = process.env.CASHFREE_API_VERSION || '2026-01-01';
  const baseUrl =
    process.env.CASHFREE_ENV === 'sandbox'
      ? 'https://sandbox.cashfree.com/pg'
      : 'https://api.cashfree.com/pg';

  const cfRes = await fetch(`${baseUrl}/orders/${encodeURIComponent(order.id)}`, {
    headers: {
      'x-client-id': appId,
      'x-client-secret': secretKey,
      'x-api-version': apiVersion,
    },
    cache: 'no-store',
  });

  if (!cfRes.ok) {
    return 'pending';
  }

  const cfOrder = (await cfRes.json()) as {
    order_status?: string;
    order_amount?: number;
  };
  const cfStatus = String(cfOrder.order_status || '').toUpperCase();
  const db = getMtServiceDb();

  if (cfStatus === 'PAID') {
    const cfPaise = Math.round(Number(cfOrder.order_amount ?? 0) * 100);
    if (cfPaise === Number(order.amount_paise)) {
      const nowIso = new Date().toISOString();
      await db
        .from('mt_orders')
        .update({ status: 'paid', paid_at: nowIso })
        .eq('id', order.id)
        .neq('status', 'paid');

      await grantStudentOrderAccess({
        studentId: order.student_id,
        testId: order.test_id,
        bundleId: order.bundle_id,
        purchaseType: order.purchase_type,
        orderId: order.id,
      });
      return 'paid';
    }
  }

  if (cfStatus === 'EXPIRED' || cfStatus === 'TERMINATED' || cfStatus === 'CANCELLED') {
    await db
      .from('mt_orders')
      .update({ status: 'expired' })
      .eq('id', order.id)
      .eq('status', 'pending');
    return 'expired';
  }

  return 'pending';
}
