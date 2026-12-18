import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireAdmin } from '@/lib/mt/auth';
import { handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin_ledger:${admin.userId}`, 60, MT_RATE_LIMITS.admin, {
      skipDb: true,
    });

    const url = new URL(request.url);
    const startIso = url.searchParams.get('startIso');
    const endIso = url.searchParams.get('endIso');
    const db = getMtServiceDb();

    let ordersQ = db
      .from('mt_orders')
      .select(
        'id, student_id, test_id, amount_paise, refund_amount_paise, status, payment_gateway, cf_order_id, cf_payment_id, refunded_at, created_at'
      )
      .order('created_at', { ascending: false })
      .limit(200);
    if (startIso) ordersQ = ordersQ.gte('created_at', startIso);
    if (endIso) ordersQ = ordersQ.lte('created_at', endIso);

    let verifiedQ = db
      .from('mt_verified_payments')
      .select(
        'id, student_id, amount_paise, status, cf_order_id, cf_payment_id, customer_email, created_at'
      )
      .order('created_at', { ascending: false })
      .limit(100);
    if (startIso) verifiedQ = verifiedQ.gte('created_at', startIso);
    if (endIso) verifiedQ = verifiedQ.lte('created_at', endIso);

    const [{ data: orders }, { data: verified }] = await Promise.all([ordersQ, verifiedQ]);

    const testIds = [
      ...new Set((orders ?? []).map((o) => o.test_id as string).filter(Boolean)),
    ];
    const studentIds = [
      ...new Set(
        [
          ...(orders ?? []).map((o) => o.student_id as string),
          ...(verified ?? []).map((v) => v.student_id as string),
        ].filter(Boolean)
      ),
    ];

    const [{ data: tests }, { data: profiles }] = await Promise.all([
      testIds.length > 0
        ? db.from('mt_tests').select('id, title').in('id', testIds)
        : Promise.resolve({ data: [] }),
      studentIds.length > 0
        ? db
            .from('mt_student_profiles')
            .select('student_id, full_name, email')
            .in('student_id', studentIds)
        : Promise.resolve({ data: [] }),
    ]);

    const testMap = new Map(
      (tests ?? []).map((t) => [t.id as string, (t.title as string) || 'Mock Test'])
    );
    const profileMap = new Map(
      (profiles ?? []).map((p) => [
        p.student_id as string,
        {
          full_name: (p.full_name as string) || 'Student',
          email: (p.email as string) || '',
        },
      ])
    );

    const entries = [
      ...(orders ?? []).map((o) => {
        const prof = profileMap.get(o.student_id as string);
        const st = String(o.status || 'pending');
        const amt = Number(o.amount_paise ?? 0);
        const ref =
          st === 'refunded'
            ? Number(o.refund_amount_paise || amt)
            : st === 'partially_refunded'
              ? Number(o.refund_amount_paise || 0)
              : 0;
        return {
          id: o.id as string,
          cf_order_id: (o.cf_order_id as string | null) ?? null,
          student_name: prof?.full_name || 'Student',
          student_email: prof?.email || '',
          product_name: testMap.get(o.test_id as string) || 'Mock Test',
          amount_paise: amt,
          refund_amount_paise: ref,
          status: st,
          gateway: (o.payment_gateway as string) || 'Cashfree',
          created_at: o.created_at as string,
        };
      }),
      ...(verified ?? []).map((v) => {
        const prof = v.student_id ? profileMap.get(v.student_id as string) : undefined;
        const st = String(v.status || 'paid');
        const amt = Number(v.amount_paise ?? 0);
        return {
          id: (v.cf_order_id as string) || (v.id as string),
          cf_order_id: (v.cf_payment_id as string | null) ?? null,
          student_name: prof?.full_name || 'Payment Form Student',
          student_email: prof?.email || (v.customer_email as string) || '',
          product_name: 'Mock Test Pass (Payment Form)',
          amount_paise: amt,
          refund_amount_paise: st === 'refunded' ? amt : 0,
          status: st,
          gateway: 'Cashfree Form',
          created_at: v.created_at as string,
        };
      }),
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    let grossSuccessPaise = 0;
    let totalRefundPaise = 0;
    for (const e of entries) {
      if (e.status === 'paid' || e.status === 'refunded' || e.status === 'partially_refunded') {
        grossSuccessPaise += e.amount_paise;
      }
      totalRefundPaise += e.refund_amount_paise;
    }

    return NextResponse.json({
      entries,
      summary: {
        gross_success_paise: grossSuccessPaise,
        total_refund_paise: totalRefundPaise,
        net_revenue_paise: Math.max(0, grossSuccessPaise - totalRefundPaise),
      },
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
