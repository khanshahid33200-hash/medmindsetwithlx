import { NextResponse } from 'next/server';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { handleMtRouteError } from '@/lib/mt/errors';
import { grantStudentOrderAccess, verifyAndSyncCashfreeOrder } from '@/lib/mt/payments';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';
import { computeCompetitionRanks } from '@/lib/mt/scoring';

export async function GET() {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`dashboard:${student.studentId}`, 60, MT_RATE_LIMITS.publicList, {
      skipDb: true,
    });
    const db = getMtServiceDb();
    const fallbackCode = `LX-${student.studentId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;

    const [
      profileRes,
      { data: tests },
      accessRes,
      { data: attempts },
      { data: allFirstResults },
      ordersRes,
      { data: verifiedPayments },
      { data: bundles },
      { data: bundleTests },
    ] = await Promise.all([
      db
        .from('mt_student_profiles')
        .select(
          'student_id, student_code, email, full_name, avatar_url, nickname, phone, dob, gender, state, city, created_at'
        )
        .eq('student_id', student.studentId)
        .maybeSingle(),
      db
        .from('mt_tests')
        .select(
          'id, slug, title, category, subject, description, duration_min, marks_correct, marks_negative, price_paise, payment_url, status, starts_at, ends_at, created_at'
        )
        .in('status', ['published', 'closed'])
        .order('created_at', { ascending: false })
        .limit(100),
      db
        .from('mt_access')
        .select('test_id, order_id, access_source, bundle_id, granted_at, revoked_at')
        .eq('student_id', student.studentId)
        .order('granted_at', { ascending: false }),
      db
        .from('mt_attempts')
        .select(
          'id, test_id, attempt_no, status, ranked, started_at, expires_at, submitted_at, score, correct, wrong, unattempted, accuracy'
        )
        .eq('student_id', student.studentId)
        .order('started_at', { ascending: false })
        .limit(100),
      db
        .from('mt_first_results')
        .select('student_id, test_id, score')
        .order('score', { ascending: false }),
      db
        .from('mt_orders')
        .select(
          'id, test_id, bundle_id, amount_paise, original_amount_paise, discount_paise, purchase_type, payment_gateway, payment_method, status, cf_order_id, cf_payment_id, refund_amount_paise, refunded_at, paid_at, created_at'
        )
        .eq('student_id', student.studentId)
        .order('created_at', { ascending: false })
        .limit(50),
      db
        .from('mt_verified_payments')
        .select('id, cf_payment_id, cf_order_id, amount_paise, status, paid_at, created_at')
        .eq('student_id', student.studentId)
        .order('created_at', { ascending: false })
        .limit(50),
      db
        .from('mt_bundles')
        .select('id, slug, title, description, price_paise, status, created_at')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(25),
      db.from('mt_bundle_tests').select('bundle_id, test_id'),
    ]);

    // Fallback to base 008 columns if migration 013 has not been applied yet
    let profileRow = profileRes.data as Record<string, unknown> | null;
    if (profileRes.error) {
      const { data: baseProfile } = await db
        .from('mt_student_profiles')
        .select('student_id, email, full_name, avatar_url, nickname, phone, created_at')
        .eq('student_id', student.studentId)
        .maybeSingle();
      profileRow = baseProfile as Record<string, unknown> | null;
    }

    let accessRows = (accessRes.data ?? []) as Array<Record<string, unknown>>;
    if (accessRes.error) {
      const { data: baseAccess } = await db
        .from('mt_access')
        .select('test_id, order_id, granted_at, revoked_at')
        .eq('student_id', student.studentId)
        .order('granted_at', { ascending: false });
      accessRows = (baseAccess ?? []) as Array<Record<string, unknown>>;
    }

    let orders = (ordersRes.data ?? []) as Array<Record<string, unknown>>;
    if (ordersRes.error) {
      const { data: baseOrders } = await db
        .from('mt_orders')
        .select(
          'id, test_id, amount_paise, payment_method, status, cf_order_id, cf_payment_id, paid_at, created_at'
        )
        .eq('student_id', student.studentId)
        .order('created_at', { ascending: false })
        .limit(50);
      orders = (baseOrders ?? []) as Array<Record<string, unknown>>;
    }

    const profile = profileRow
      ? { ...profileRow, student_code: profileRow.student_code || fallbackCode }
      : {
          student_id: student.studentId,
          student_code: fallbackCode,
          email: student.email,
          full_name: student.fullName,
          avatar_url: student.avatarUrl,
          nickname: null,
          phone: null,
          dob: null,
          gender: null,
          state: null,
          city: null,
          created_at: new Date().toISOString(),
        };

    const testIds = (tests ?? []).map((t) => t.id as string);
    const qCounts = new Map<string, number>();
    if (testIds.length > 0) {
      const { data: qRows } = await db
        .from('mt_questions')
        .select('test_id, status')
        .in('test_id', testIds);
      for (const r of qRows ?? []) {
        if (r.status === 'dropped') continue;
        const tid = r.test_id as string;
        qCounts.set(tid, (qCounts.get(tid) ?? 0) + 1);
      }
    }

    // Auto-verify only recent pending Cashfree orders (within 45 mins) before returning dashboard lists
    const recentCutoffMs = Date.now() - 45 * 60 * 1000;
    const pendingOrders = (orders ?? [])
      .filter((o) => {
        if (o.status !== 'pending') return false;
        const ts = new Date(String(o.created_at || '')).getTime();
        return Number.isFinite(ts) && ts >= recentCutoffMs;
      })
      .slice(0, 2);
    let refreshedAccessRows = accessRows;
    let anyUnlocked = false;
    if (pendingOrders.length > 0) {
      for (const po of pendingOrders) {
        const resStatus = await verifyAndSyncCashfreeOrder({
          id: po.id as string,
          student_id: student.studentId,
          test_id: po.test_id as string,
          bundle_id: (po.bundle_id as string | null) ?? null,
          purchase_type: (po.purchase_type as string | null) ?? null,
          amount_paise: Number(po.amount_paise),
          status: String(po.status),
        });
        if (resStatus === 'paid') {
          po.status = 'paid';
          anyUnlocked = true;
        }
      }
    }

    // Heal any paid bundle orders whose included tests are not all unlocked in mt_access yet
    const paidBundleOrders = (orders ?? []).filter(
      (o) => o.status === 'paid' && o.purchase_type === 'bundle' && Boolean(o.bundle_id)
    );
    if (paidBundleOrders.length > 0) {
      const currentOwnedSet = new Set(
        refreshedAccessRows.filter((a) => a.revoked_at === null).map((a) => a.test_id as string)
      );
      const bundleTestsById = new Map<string, string[]>();
      for (const bt of bundleTests ?? []) {
        const bid = bt.bundle_id as string;
        const arr = bundleTestsById.get(bid) ?? [];
        arr.push(bt.test_id as string);
        bundleTestsById.set(bid, arr);
      }
      for (const bo of paidBundleOrders) {
        const bid = bo.bundle_id as string;
        const tids = bundleTestsById.get(bid) ?? [];
        if (tids.some((tid) => !currentOwnedSet.has(tid))) {
          await grantStudentOrderAccess({
            studentId: student.studentId,
            testId: bo.test_id as string,
            bundleId: bid,
            purchaseType: 'bundle',
            orderId: bo.id as string,
          });
          anyUnlocked = true;
        }
      }
    }

    if (anyUnlocked) {
      const { data: latestAcc } = await db
        .from('mt_access')
        .select('test_id, order_id, access_source, bundle_id, granted_at, revoked_at')
        .eq('student_id', student.studentId)
        .order('granted_at', { ascending: false });
      refreshedAccessRows = (latestAcc ?? []) as Array<Record<string, unknown>>;
    }

    const testMap = new Map((tests ?? []).map((t) => [t.id as string, t]));
    const activeAccessList = (refreshedAccessRows ?? []).filter((a) => a.revoked_at === null);
    const accessMap = new Map(activeAccessList.map((a) => [a.test_id as string, a]));

    // Purchased Tests (sorted newest purchase first)
    const purchasedTests = activeAccessList
      .map((acc) => {
        const t = testMap.get(acc.test_id as string);
        if (!t) return null;
        const qCount = qCounts.get(t.id as string) ?? 0;
        const maxMarks = Math.round(qCount * Number(t.marks_correct) * 100) / 100;
        return {
          id: t.id as string,
          slug: t.slug as string,
          title: t.title as string,
          category: (t.category as string | null) ?? 'Nursing Officer',
          purchase_date: acc.granted_at as string,
          purchase_type: acc.access_source === 'bundle' ? ('Bundle' as const) : ('Single' as const),
          duration_min: Number(t.duration_min),
          question_count: qCount,
          max_marks: maxMarks,
          status: t.status as string,
          created_at: t.created_at as string,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    // Free tests also count as accessible if price_paise === 0
    const availableTests = (tests ?? [])
      .filter((t) => t.status === 'published' && !accessMap.has(t.id as string))
      .map((t) => {
        const qCount = qCounts.get(t.id as string) ?? 0;
        const maxMarks = Math.round(qCount * Number(t.marks_correct) * 100) / 100;
        return {
          id: t.id as string,
          slug: t.slug as string,
          title: t.title as string,
          category: (t.category as string | null) ?? 'Nursing Officer',
          description: (t.description as string | null) ?? '',
          duration_min: Number(t.duration_min),
          marks_correct: Number(t.marks_correct),
          marks_negative: Number(t.marks_negative),
          price_paise: Number(t.price_paise),
          payment_url: (t.payment_url as string | null) ?? null,
          question_count: qCount,
          max_marks: maxMarks,
          created_at: t.created_at as string,
        };
      });

    // Active (in_progress & not expired) attempt
    const nowMs = Date.now();
    const activeAttemptRow = (attempts ?? []).find(
      (a) =>
        a.status === 'in_progress' &&
        new Date(a.expires_at as string).getTime() + 15000 > nowMs
    );
    const activeTest = activeAttemptRow ? testMap.get(activeAttemptRow.test_id as string) : null;
    const activeAttempt =
      activeAttemptRow && activeTest
        ? {
            attempt_id: activeAttemptRow.id as string,
            test_slug: activeTest.slug as string,
            test_title: activeTest.title as string,
            expires_at: activeAttemptRow.expires_at as string,
          }
        : null;

    // Leaderboard rank lookup per test
    const ranksByTest = new Map<string, { rank: number | null; total: number }>();
    const resultsByTest = new Map<string, Array<{ student_id: string; score: number }>>();
    for (const r of allFirstResults ?? []) {
      const tid = r.test_id as string;
      const list = resultsByTest.get(tid) ?? [];
      list.push({ student_id: r.student_id as string, score: Number(r.score) });
      resultsByTest.set(tid, list);
    }
    for (const [tid, list] of resultsByTest.entries()) {
      const ranked = computeCompetitionRanks(list);
      const mine = ranked.find((x) => x.student_id === student.studentId);
      ranksByTest.set(tid, { rank: mine?.rank ?? null, total: ranked.length });
    }

    const finalizedAttempts = (attempts ?? []).filter((a) => a.status !== 'in_progress');
    let totalCorrect = 0;
    let totalWrong = 0;
    let totalUnattempted = 0;
    let sumMarks = 0;
    let highestMarks = finalizedAttempts.length > 0 ? Number(finalizedAttempts[0].score ?? 0) : 0;
    let sumPct = 0;

    const recentTestPerformance = finalizedAttempts.slice(0, 10).map((a) => {
      const t = testMap.get(a.test_id as string);
      const qCount = t ? (qCounts.get(t.id as string) ?? 0) : 0;
      const maxMarks = t ? Math.round(qCount * Number(t.marks_correct) * 100) / 100 : 100;
      const marks = Number(a.score ?? 0);
      const pct = maxMarks > 0 ? Math.round((marks / maxMarks) * 10000) / 100 : 0;
      const lb = ranksByTest.get(a.test_id as string);

      return {
        attempt_id: a.id as string,
        test_id: a.test_id as string,
        test_slug: (t?.slug as string) ?? '',
        test_title: (t?.title as string) ?? 'Mock Test',
        attempt_date: (a.submitted_at || a.started_at) as string,
        marks_obtained: marks,
        max_marks: maxMarks,
        percentage: pct,
        rank: a.ranked ? (lb?.rank ?? null) : null,
        total_participants: lb?.total ?? 0,
        ranked: Boolean(a.ranked),
      };
    });

    for (const a of finalizedAttempts) {
      const c = Number(a.correct ?? 0);
      const w = Number(a.wrong ?? 0);
      const u = Number(a.unattempted ?? 0);
      const marks = Number(a.score ?? 0);
      const t = testMap.get(a.test_id as string);
      const qCount = t ? (qCounts.get(t.id as string) ?? 0) : 0;
      const maxMarks = t ? Math.round(qCount * Number(t.marks_correct) * 100) / 100 : 100;
      const pct = maxMarks > 0 ? (marks / maxMarks) * 100 : 0;

      totalCorrect += c;
      totalWrong += w;
      totalUnattempted += u;
      sumMarks += marks;
      sumPct += pct;
      if (marks > highestMarks) highestMarks = marks;
    }

    const attemptedCount = finalizedAttempts.length;
    const totalQuestionsAttempted = totalCorrect + totalWrong;
    const overallAccuracy =
      totalQuestionsAttempted > 0
        ? Math.round((totalCorrect / totalQuestionsAttempted) * 10000) / 100
        : 0;

    const myRanks = [...ranksByTest.values()]
      .map((x) => x.rank)
      .filter((r): r is number => r !== null);
    const bestRank = myRanks.length > 0 ? Math.min(...myRanks) : null;

    const stats = {
      availableTestsCount: availableTests.length,
      purchasedTestsCount: purchasedTests.length,
      attemptedTestsCount: attemptedCount,
      bestRank,
    };

    const performance = {
      totalTestsAttempted: attemptedCount,
      avgMarks: attemptedCount > 0 ? Math.round((sumMarks / attemptedCount) * 100) / 100 : 0,
      highestMarks: attemptedCount > 0 ? Math.round(highestMarks * 100) / 100 : 0,
      avgPercentage: attemptedCount > 0 ? Math.round((sumPct / attemptedCount) * 100) / 100 : 0,
      overallAccuracy,
      totalQuestionsAttempted,
      correctAnswers: totalCorrect,
      incorrectAnswers: totalWrong,
      unansweredQuestions: totalUnattempted,
    };

    // Complete Payment History (all statuses)
    const orderRows = (orders ?? []).map((o) => {
      const t = testMap.get(o.test_id as string);
      const statusMap: Record<string, string> = {
        paid: 'Successful',
        failed: 'Failed',
        pending: 'Pending',
        created: 'Pending',
        expired: 'Pending',
        refunded: 'Refunded',
        partially_refunded: 'Partially refunded',
      };
      return {
        id: o.id as string,
        transaction_id: (o.cf_payment_id as string | null) || (o.cf_order_id as string | null) || (o.id as string),
        order_id: o.id as string,
        product_name: (t?.title as string) ?? 'Mock Test',
        purchase_type: o.purchase_type === 'bundle' ? 'Bundle' : 'Single Test',
        original_amount_paise: Number(o.original_amount_paise ?? o.amount_paise),
        discount_paise: Number(o.discount_paise ?? 0),
        amount_paise: Number(o.amount_paise),
        payment_gateway: (o.payment_gateway as string) || 'Cashfree',
        payment_method: (o.payment_method as string | null) ?? 'UPI / Card',
        status: statusMap[String(o.status)] || String(o.status),
        raw_status: String(o.status),
        refund_amount_paise: Number(o.refund_amount_paise ?? 0),
        refunded_at: (o.refunded_at as string | null) ?? null,
        created_at: (o.paid_at || o.created_at) as string,
      };
    });

    const verifiedRows = (verifiedPayments ?? [])
      .filter((vp) => !orderRows.some((o) => o.transaction_id === vp.cf_payment_id))
      .map((vp) => ({
        id: vp.id as string,
        transaction_id: vp.cf_payment_id as string,
        order_id: (vp.cf_order_id as string | null) || (vp.cf_payment_id as string),
        product_name: 'Mock Test Pass (Cashfree Form)',
        purchase_type: 'Single Test',
        original_amount_paise: Number(vp.amount_paise),
        discount_paise: 0,
        amount_paise: Number(vp.amount_paise),
        payment_gateway: 'Cashfree',
        payment_method: 'Cashfree Payment Form',
        status: vp.status === 'refunded' ? 'Refunded' : 'Successful',
        raw_status: vp.status as string,
        refund_amount_paise: 0,
        refunded_at: null,
        created_at: (vp.paid_at || vp.created_at) as string,
      }));

    const paymentHistory = [...orderRows, ...verifiedRows].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    const recentActivity = [
      ...purchasedTests.slice(0, 3).map((p) => ({
        id: `pur-${p.id}`,
        type: 'Purchased',
        title: p.title,
        subtitle: `${p.purchase_type} Test Unlocked`,
        timestamp: p.purchase_date,
      })),
      ...recentTestPerformance.slice(0, 3).map((a) => ({
        id: `att-${a.attempt_id}`,
        type: 'Attempted',
        title: a.test_title,
        subtitle: `Score: ${a.marks_obtained}/${a.max_marks} (${a.percentage}%)`,
        timestamp: a.attempt_date,
      })),
      ...paymentHistory.slice(0, 3).map((pay) => ({
        id: `pay-${pay.id}`,
        type: 'Payment',
        title: `${pay.product_name} — ₹${(pay.amount_paise / 100).toFixed(0)}`,
        subtitle: `Status: ${pay.status}`,
        timestamp: pay.created_at,
      })),
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const bundleTestsByBundle = new Map<string, string[]>();
    for (const bt of bundleTests ?? []) {
      const bid = bt.bundle_id as string;
      const arr = bundleTestsByBundle.get(bid) ?? [];
      arr.push(bt.test_id as string);
      bundleTestsByBundle.set(bid, arr);
    }
    const offers = (bundles ?? [])
      .map((b) => {
        const tids = bundleTestsByBundle.get(b.id as string) ?? [];
        const includedTests = tids
          .map((tid) => testMap.get(tid))
          .filter((x): x is NonNullable<typeof x> => Boolean(x))
          .map((t) => ({ id: t.id as string, title: t.title as string, price_paise: Number(t.price_paise) }));
        const originalPricePaise = includedTests.reduce((s, t) => s + t.price_paise, 0);
        const allOwned =
          includedTests.length > 0 && includedTests.every((t) => accessMap.has(t.id));
        return {
          id: b.id as string,
          slug: b.slug as string,
          title: b.title as string,
          description: (b.description as string | null) ?? '',
          price_paise: Number(b.price_paise ?? 0),
          original_price_paise: originalPricePaise,
          tests: includedTests,
          all_owned: allOwned,
          created_at: b.created_at as string,
        };
      })
      .filter((o) => o.tests.length > 0 && o.price_paise > 0);

    return NextResponse.json(
      {
        profile,
        stats,
        performance,
        recentTestPerformance,
        recentActivity: recentActivity.slice(0, 8),
        activeAttempt,
        purchasedTests,
        availableTests,
        offers,
        paymentHistory,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return handleMtRouteError(err);
  }
}
