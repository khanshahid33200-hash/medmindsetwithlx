import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { grantStudentTestAccess, verifyAndSyncCashfreeOrder } from '@/lib/mt/payments';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`access:${student.studentId}`, 60, MT_RATE_LIMITS.publicList, {
      skipDb: true,
    });
    const { id: testId } = await context.params;
    const db = getMtServiceDb();

    const { data: test } = await db
      .from('mt_tests')
      .select('id, price_paise, status, practice_after_close')
      .eq('id', testId)
      .maybeSingle();

    if (!test || test.status === 'draft') {
      throw new MtApiError('NOT_FOUND', 'Mock test not found.', 404);
    }

    const [{ data: accessRow }, { data: activeAttempt }, { count: attemptsCount }, { data: profile }] =
      await Promise.all([
        db
          .from('mt_access')
          .select('revoked_at')
          .eq('student_id', student.studentId)
          .eq('test_id', testId)
          .maybeSingle(),
        db
          .from('mt_attempts')
          .select('id, expires_at')
          .eq('student_id', student.studentId)
          .eq('test_id', testId)
          .eq('status', 'in_progress')
          .gt('expires_at', new Date().toISOString())
          .maybeSingle(),
        db
          .from('mt_attempts')
          .select('id', { count: 'exact', head: true })
          .eq('student_id', student.studentId)
          .eq('test_id', testId),
        db
          .from('mt_student_profiles')
          .select('full_name, phone, city')
          .eq('student_id', student.studentId)
          .maybeSingle(),
      ]);

    let owned =
      test.price_paise === 0 || (Boolean(accessRow) && accessRow?.revoked_at === null);

    // 1. If student has a paid or recent pending Cashfree PG order (single or bundle covering this test), verify/unlock now
    if (!owned && test.price_paise > 0) {
      const recentCutoff = new Date(Date.now() - 45 * 60 * 1000).toISOString();
      const { data: bLinks } = await db
        .from('mt_bundle_tests')
        .select('bundle_id')
        .eq('test_id', testId);
      const coveringBundleIds = Array.from(
        new Set((bLinks ?? []).map((b) => b.bundle_id as string).filter(Boolean))
      );

      let ordQuery = db
        .from('mt_orders')
        .select('id, student_id, test_id, bundle_id, purchase_type, amount_paise, status, created_at')
        .eq('student_id', student.studentId)
        .in('status', ['pending', 'paid'])
        .order('created_at', { ascending: false })
        .limit(10);

      ordQuery =
        coveringBundleIds.length > 0
          ? ordQuery.or(`test_id.eq.${testId},bundle_id.in.(${coveringBundleIds.join(',')})`)
          : ordQuery.eq('test_id', testId);

      const { data: candidateOrders } = await ordQuery;

      for (const ord of candidateOrders ?? []) {
        if (
          ord.status === 'pending' &&
          new Date(String(ord.created_at || '')).getTime() < new Date(recentCutoff).getTime()
        ) {
          continue;
        }
        const resStatus = await verifyAndSyncCashfreeOrder({
          id: ord.id as string,
          student_id: ord.student_id as string,
          test_id: ord.test_id as string,
          bundle_id: (ord.bundle_id as string | null) ?? null,
          purchase_type: (ord.purchase_type as string | null) ?? null,
          amount_paise: Number(ord.amount_paise),
          status: String(ord.status),
        });
        if (resStatus === 'paid') {
          owned = true;
          break;
        }
      }
    }

    // 2. Also check verified Cashfree Payment Form records by student email/phone
    if (!owned && test.price_paise > 0) {
      const emailLower = student.email.trim().toLowerCase();
      const phone = (profile?.phone as string | null) ?? null;

      let paidQuery = db
        .from('mt_verified_payments')
        .select('id')
        .eq('status', 'paid')
        .gte('amount_paise', test.price_paise)
        .limit(1);

      if (emailLower && phone) {
        paidQuery = paidQuery.or(`customer_email.ilike.${emailLower},customer_phone.eq.${phone}`);
      } else if (emailLower) {
        paidQuery = paidQuery.ilike('customer_email', emailLower);
      } else if (phone) {
        paidQuery = paidQuery.eq('customer_phone', phone);
      }

      const { data: matchedPayment } = await paidQuery.maybeSingle();
      if (matchedPayment) {
        await grantStudentTestAccess({
          studentId: student.studentId,
          testId,
          accessSource: 'single',
        });
        owned = true;
      }
    }

    const [localPart, domainPart] = (student.email || '').split('@');
    const maskedEmail =
      localPart && domainPart
        ? `${localPart.slice(0, 3)}***@${domainPart}`
        : 'Student';
    const studentLabel = `${maskedEmail} · LX-${student.studentId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;

    return NextResponse.json({
      owned,
      price_paise: test.price_paise,
      status: test.status,
      active_attempt_id: activeAttempt?.id ?? null,
      expires_at: activeAttempt?.expires_at ?? null,
      server_time: new Date().toISOString(),
      attempts_count: attemptsCount ?? 0,
      student_label: studentLabel,
      student_name: (profile?.full_name as string | null) || student.fullName || '',
      student_city: (profile?.city as string | null) || '',
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
