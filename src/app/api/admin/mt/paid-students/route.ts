import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb, requireAdmin } from '@/lib/mt/auth';
import { handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin_paid_students:${admin.userId}`, 60, MT_RATE_LIMITS.admin, {
      skipDb: true,
    });

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 10) || 10));
    const testId = (searchParams.get('test_id') || '').trim();
    const startIso = (searchParams.get('startIso') || '').trim();
    const endIso = (searchParams.get('endIso') || '').trim();

    const db = getMtServiceDb();

    let ordersQuery = db
      .from('mt_orders')
      .select('id, student_id, test_id, created_at, paid_at')
      .eq('status', 'paid')
      .order('created_at', { ascending: false })
      .limit(2000);

    if (testId) ordersQuery = ordersQuery.eq('test_id', testId);
    if (startIso) ordersQuery = ordersQuery.gte('created_at', startIso);
    if (endIso) ordersQuery = ordersQuery.lte('created_at', endIso);

    const { data: orderRows, error: ordErr } = await ordersQuery;
    if (ordErr) {
      return NextResponse.json(
        { error: { code: 'DB_ERROR', message: ordErr.message } },
        { status: 500 }
      );
    }

    // Deduplicate by test_id + student_id so each unique successful buyer appears once per test
    const uniquePaid: Array<{
      id: string;
      student_id: string | null;
      test_id: string;
      paid_at: string;
    }> = [];
    const seen = new Set<string>();
    for (const row of orderRows ?? []) {
      const tid = String(row.test_id || '');
      const sid = (row.student_id as string | null) ?? null;
      const key = `${tid}:${sid || row.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      uniquePaid.push({
        id: row.id as string,
        student_id: sid,
        test_id: tid,
        paid_at: (row.paid_at as string | null) || (row.created_at as string),
      });
    }

    const total = uniquePaid.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;
    const pageRows = uniquePaid.slice(offset, offset + limit);

    const pageStudentIds = Array.from(
      new Set(pageRows.map((r) => r.student_id).filter((x): x is string => Boolean(x)))
    );
    const pageTestIds = Array.from(new Set(pageRows.map((r) => r.test_id).filter(Boolean)));

    const [profilesRes, testsRes] = await Promise.all([
      pageStudentIds.length > 0
        ? db
            .from('mt_student_profiles')
            .select('student_id, full_name, email')
            .in('student_id', pageStudentIds)
        : Promise.resolve({
            data: [] as Array<{ student_id: string; full_name: string | null; email: string | null }>,
          }),
      pageTestIds.length > 0
        ? db.from('mt_tests').select('id, title').in('id', pageTestIds)
        : Promise.resolve({ data: [] as Array<{ id: string; title: string | null }> }),
    ]);

    const profileMap = new Map(
      (profilesRes.data ?? []).map((p) => [
        p.student_id as string,
        {
          full_name: (p.full_name as string | null) || 'Student',
          email: (p.email as string | null) || '',
        },
      ])
    );
    const testMap = new Map(
      (testsRes.data ?? []).map((t) => [t.id as string, (t.title as string | null) || 'Mock Test'])
    );

    const students = pageRows.map((r, idx) => {
      const prof = r.student_id ? profileMap.get(r.student_id) : undefined;
      return {
        sr_no: offset + idx + 1,
        id: r.id,
        student_name: prof?.full_name || 'Student',
        student_email: prof?.email || '',
        test_title: testMap.get(r.test_id) || 'Mock Test',
        amount_inr: 10,
        paid_at: r.paid_at,
      };
    });

    return NextResponse.json({
      students,
      page: safePage,
      limit,
      total,
      totalPages,
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
