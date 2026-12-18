import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireAdmin } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin, { skipDb: true });

    const { id: testId } = await context.params;
    const url = new URL(request.url);
    const studentId = url.searchParams.get('studentId');
    const db = getMtServiceDb();

    // 1. Single student activity view (loaded only when admin clicks on a student name)
    if (studentId) {
      const [{ data: profile }, { data: access }, { data: orders }, { data: attempts }] =
        await Promise.all([
          db
            .from('mt_student_profiles')
            .select('student_id, student_code, full_name, email, phone')
            .eq('student_id', studentId)
            .maybeSingle(),
          db
            .from('mt_access')
            .select('order_id, granted_at, revoked_at')
            .eq('student_id', studentId)
            .eq('test_id', testId)
            .maybeSingle(),
          db
            .from('mt_orders')
            .select('id, amount_paise, status, payment_gateway, created_at')
            .eq('student_id', studentId)
            .eq('test_id', testId)
            .order('created_at', { ascending: false })
            .limit(5),
          db
            .from('mt_attempts')
            .select(
              'id, attempt_no, status, ranked, score, correct, wrong, unattempted, accuracy, tab_hidden_count, started_at, expires_at, submitted_at'
            )
            .eq('test_id', testId)
            .eq('student_id', studentId)
            .order('attempt_no', { ascending: true }),
        ]);

      return NextResponse.json({
        student: {
          student_id: studentId,
          student_code: profile?.student_code || `LX-${studentId.slice(0, 8).toUpperCase()}`,
          full_name: profile?.full_name || 'Student',
          email: profile?.email || '',
          phone: profile?.phone || null,
        },
        access: access ?? null,
        orders: orders ?? [],
        attempts: (attempts ?? []).map((a) => ({
          ...a,
          score: a.score !== null && a.score !== undefined ? Number(a.score) : null,
          accuracy: a.accuracy !== null && a.accuracy !== undefined ? Number(a.accuracy) : null,
        })),
      });
    }

    // 2. Test-wide 1st attempt student list (loaded only when admin clicks "Show Students List")
    const { data: firstAttempts, error } = await db
      .from('mt_attempts')
      .select('student_id, status, score, correct, wrong, accuracy, started_at, submitted_at')
      .eq('test_id', testId)
      .eq('attempt_no', 1)
      .order('score', { ascending: false, nullsFirst: false })
      .limit(200);

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    const rows = firstAttempts ?? [];
    const studentIds = [...new Set(rows.map((r) => r.student_id as string).filter(Boolean))];
    const profileMap = new Map<string, { full_name: string; email: string }>();

    if (studentIds.length > 0) {
      const { data: profiles } = await db
        .from('mt_student_profiles')
        .select('student_id, full_name, email')
        .in('student_id', studentIds);

      for (const p of profiles ?? []) {
        profileMap.set(p.student_id as string, {
          full_name: (p.full_name as string) || 'Student',
          email: (p.email as string) || '',
        });
      }
    }

    const students = rows.map((r) => {
      const prof = profileMap.get(r.student_id as string);
      return {
        student_id: r.student_id as string,
        full_name: prof?.full_name || 'Student',
        email: prof?.email || '',
        first_attempt_status: String(r.status || ''),
        first_attempt_marks:
          r.score !== null && r.score !== undefined ? Number(r.score) : null,
        correct: r.correct ?? null,
        wrong: r.wrong ?? null,
        accuracy: r.accuracy !== null && r.accuracy !== undefined ? Number(r.accuracy) : null,
        started_at: r.started_at as string,
        submitted_at: (r.submitted_at as string | null) ?? null,
      };
    });

    return NextResponse.json({ students });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
