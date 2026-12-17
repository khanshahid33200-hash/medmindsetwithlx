import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const student = await requireStudent();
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

    // Lazy finalize expired attempts for this test
    await db.rpc('mt_finalize_expired', { p_test_id: testId });

    const [{ data: accessRow }, { data: activeAttempt }, { count: attemptsCount }] =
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
          .maybeSingle(),
        db
          .from('mt_attempts')
          .select('id', { count: 'exact', head: true })
          .eq('student_id', student.studentId)
          .eq('test_id', testId),
      ]);

    let owned =
      test.price_paise === 0 || (Boolean(accessRow) && accessRow?.revoked_at === null);

    // If paid test isn't in mt_access yet, check verified Cashfree Form payments by student email/phone
    if (!owned && test.price_paise > 0) {
      const { data: profile } = await db
        .from('mt_student_profiles')
        .select('phone')
        .eq('student_id', student.studentId)
        .maybeSingle();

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
        await db
          .from('mt_access')
          .upsert(
            {
              student_id: student.studentId,
              test_id: testId,
              granted_at: new Date().toISOString(),
            },
            { onConflict: 'student_id,test_id', ignoreDuplicates: true }
          );
        owned = true;
      }
    }

    return NextResponse.json({
      owned,
      price_paise: test.price_paise,
      status: test.status,
      active_attempt_id: activeAttempt?.id ?? null,
      expires_at: activeAttempt?.expires_at ?? null,
      server_time: new Date().toISOString(),
      attempts_count: attemptsCount ?? 0,
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
