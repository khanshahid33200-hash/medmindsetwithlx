import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireAdmin, writeMtAuditLog } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

const createTestSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase letters, numbers, and hyphens.'),
    category: z.string().trim().max(80).optional().default(''),
    subject: z.string().trim().max(80).optional().default(''),
    description: z.string().trim().max(2000).optional().default(''),
    instructions: z.string().trim().max(4000).optional().default(''),
    duration_min: z.number().int().min(1).max(300).default(120),
    marks_correct: z.number().positive().max(100).default(1),
    marks_negative: z.number().min(0).max(100).default(0.25),
    price_paise: z.number().int().min(0).max(1000000).default(1000),
    starts_at: z.string().datetime().nullable().optional().default(null),
    ends_at: z.string().datetime().nullable().optional().default(null),
    answers_release: z.enum(['after_submit', 'after_window']).default('after_window'),
    practice_after_close: z.boolean().default(false),
    light_deterrents: z.boolean().default(true),
    shuffle_questions: z.boolean().default(false),
    shuffle_options: z.boolean().default(false),
  })
  .strict();

export async function GET() {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin);
    const db = getMtServiceDb();

    const { data: tests, error } = await db
      .from('mt_tests')
      .select(
        'id, slug, title, category, subject, duration_min, marks_correct, marks_negative, price_paise, status, starts_at, ends_at, answers_release, practice_after_close, light_deterrents, shuffle_questions, shuffle_options, key_version, created_at, updated_at'
      )
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    const testIds = (tests ?? []).map((t) => t.id as string);
    const qCounts = new Map<string, number>();
    const aCounts = new Map<string, number>();
    const uniqueAttempted = new Map<string, Set<string>>();
    const uniqueSubmitted = new Map<string, Set<string>>();
    const submittedCounts = new Map<string, number>();
    const inProgressCounts = new Map<string, number>();
    const bestScores = new Map<string, number>();
    const scoreSums = new Map<string, number>();
    const scoreCounts = new Map<string, number>();
    const revPaiseMap = new Map<string, number>();
    const refPaiseMap = new Map<string, number>();
    const paidStudentSets = new Map<string, Set<string>>();
    const refStudentSets = new Map<string, Set<string>>();
    const globalPaidStudents = new Set<string>();

    const globalUniqueAttempted = new Set<string>();
    const globalUniqueSubmitted = new Set<string>();
    let globalBestScore: number | null = null;
    let totalRevenuePaise = 0;
    let totalRefundPaise = 0;

    if (testIds.length > 0) {
      const [{ data: qRows }, { data: aRows }, { data: oRows }] = await Promise.all([
        db.from('mt_questions').select('test_id').in('test_id', testIds),
        db
          .from('mt_attempts')
          .select('test_id, student_id, status, score')
          .in('test_id', testIds),
        db
          .from('mt_orders')
          .select('id, test_id, student_id, amount_paise, refund_amount_paise, status')
          .in('test_id', testIds)
          .in('status', ['paid', 'refunded', 'partially_refunded']),
      ]);
      for (const r of oRows ?? []) {
        const tid = r.test_id as string;
        const st = String(r.status || '');
        const key = String(r.student_id || r.id || '');
        if (st === 'paid') {
          let paidSet = paidStudentSets.get(tid);
          if (!paidSet) {
            paidSet = new Set<string>();
            paidStudentSets.set(tid, paidSet);
          }
          paidSet.add(key);
          globalPaidStudents.add(key);
        } else if (st === 'refunded') {
          let refSet = refStudentSets.get(tid);
          if (!refSet) {
            refSet = new Set<string>();
            refStudentSets.set(tid, refSet);
          }
          refSet.add(key);
        }
      }
      for (const tid of testIds) {
        const boughtCount = paidStudentSets.get(tid)?.size ?? 0;
        const refCount = refStudentSets.get(tid)?.size ?? 0;
        const rev = boughtCount * 1000;
        const ref = refCount * 1000;
        revPaiseMap.set(tid, rev);
        refPaiseMap.set(tid, ref);
        totalRevenuePaise += rev;
        totalRefundPaise += ref;
      }
      for (const r of qRows ?? []) {
        const tid = r.test_id as string;
        qCounts.set(tid, (qCounts.get(tid) ?? 0) + 1);
      }
      for (const r of aRows ?? []) {
        const tid = r.test_id as string;
        const sid = r.student_id as string;
        const st = String(r.status || '');
        aCounts.set(tid, (aCounts.get(tid) ?? 0) + 1);

        if (sid) {
          let attSet = uniqueAttempted.get(tid);
          if (!attSet) {
            attSet = new Set<string>();
            uniqueAttempted.set(tid, attSet);
          }
          attSet.add(sid);
          globalUniqueAttempted.add(sid);
        }

        if (st === 'in_progress') {
          inProgressCounts.set(tid, (inProgressCounts.get(tid) ?? 0) + 1);
        } else {
          submittedCounts.set(tid, (submittedCounts.get(tid) ?? 0) + 1);
          if (sid) {
            let subSet = uniqueSubmitted.get(tid);
            if (!subSet) {
              subSet = new Set<string>();
              uniqueSubmitted.set(tid, subSet);
            }
            subSet.add(sid);
            globalUniqueSubmitted.add(sid);
          }
          if (r.score !== null && r.score !== undefined) {
            const numScore = Number(r.score);
            if (Number.isFinite(numScore)) {
              const prevBest = bestScores.get(tid);
              if (prevBest === undefined || numScore > prevBest) {
                bestScores.set(tid, numScore);
              }
              if (globalBestScore === null || numScore > globalBestScore) {
                globalBestScore = numScore;
              }
              scoreSums.set(tid, (scoreSums.get(tid) ?? 0) + numScore);
              scoreCounts.set(tid, (scoreCounts.get(tid) ?? 0) + 1);
            }
          }
        }
      }
    }

    const enriched = (tests ?? []).map((t) => {
      const tid = t.id as string;
      const attemptsTotal = aCounts.get(tid) ?? 0;
      const submittedTotal = submittedCounts.get(tid) ?? 0;
      const scCount = scoreCounts.get(tid) ?? 0;
      const avgScore =
        scCount > 0 ? Number(((scoreSums.get(tid) ?? 0) / scCount).toFixed(2)) : null;
      return {
        ...t,
        marks_correct: Number(t.marks_correct),
        marks_negative: Number(t.marks_negative),
        question_count: qCounts.get(tid) ?? 0,
        attempt_count: attemptsTotal,
        unique_attempted: uniqueAttempted.get(tid)?.size ?? 0,
        unique_submitted: uniqueSubmitted.get(tid)?.size ?? 0,
        submitted_count: submittedTotal,
        in_progress_count: inProgressCounts.get(tid) ?? 0,
        best_score: bestScores.get(tid) ?? null,
        avg_score: avgScore,
        completion_rate:
          attemptsTotal > 0 ? Math.round((submittedTotal / attemptsTotal) * 100) : 0,
        unique_bought: paidStudentSets.get(tid)?.size ?? 0,
        revenue_paise: revPaiseMap.get(tid) ?? 0,
        refund_paise: refPaiseMap.get(tid) ?? 0,
      };
    });

    const summary = {
      total_tests: enriched.length,
      published_tests: enriched.filter((t) => t.status === 'published').length,
      total_questions: enriched.reduce((sum, t) => sum + t.question_count, 0),
      total_attempts: enriched.reduce((sum, t) => sum + t.attempt_count, 0),
      total_unique_students_bought: globalPaidStudents.size,
      total_unique_students_attempted: globalUniqueAttempted.size,
      total_unique_students_submitted: globalUniqueSubmitted.size,
      overall_best_score: globalBestScore,
      total_revenue_paise: totalRevenuePaise,
      total_refund_paise: totalRefundPaise,
    };

    const [{ data: bundleRows }, { data: bundleLinkRows }, { data: bundleOrderRows }] =
      await Promise.all([
        db
          .from('mt_bundles')
          .select('id, slug, title, price_paise, status, created_at')
          .order('created_at', { ascending: false })
          .limit(25),
        db.from('mt_bundle_tests').select('bundle_id, test_id'),
        db
          .from('mt_orders')
          .select('id, bundle_id, student_id, amount_paise, refund_amount_paise, status')
          .not('bundle_id', 'is', null)
          .in('status', ['paid', 'refunded', 'partially_refunded']),
      ]);

    const enrichedById = new Map(enriched.map((t) => [t.id as string, t]));
    const bLinksMap = new Map<string, string[]>();
    for (const l of bundleLinkRows ?? []) {
      const bid = l.bundle_id as string;
      const arr = bLinksMap.get(bid) ?? [];
      arr.push(l.test_id as string);
      bLinksMap.set(bid, arr);
    }

    const bundleAnalytics = (bundleRows ?? []).map((b) => {
      const bid = b.id as string;
      const tids = bLinksMap.get(bid) ?? [];
      const bOrders = (bundleOrderRows ?? []).filter((o) => o.bundle_id === bid);
      const paidStudents = new Set(
        bOrders.filter((o) => o.status === 'paid').map((o) => String(o.student_id || o.id))
      );
      const refundedStudents = new Set(
        bOrders.filter((o) => o.status === 'refunded').map((o) => String(o.student_id || o.id))
      );
      const bPrice = Number(b.price_paise ?? 0);

      const attStudents = new Set<string>();
      const subStudents = new Set<string>();
      let totalAtt = 0;
      let totalSub = 0;
      let totalInProg = 0;
      let totalQs = 0;
      let bestScore: number | null = null;

      for (const tid of tids) {
        const t = enrichedById.get(tid);
        if (!t) continue;
        totalQs += t.question_count;
        totalAtt += t.attempt_count;
        totalSub += t.submitted_count;
        totalInProg += t.in_progress_count;
        if (t.best_score !== null && (bestScore === null || t.best_score > bestScore)) {
          bestScore = t.best_score;
        }
        for (const sid of uniqueAttempted.get(tid) ?? []) attStudents.add(sid);
        for (const sid of uniqueSubmitted.get(tid) ?? []) subStudents.add(sid);
      }

      return {
        id: bid,
        slug: b.slug as string,
        title: b.title as string,
        status: b.status as string,
        price_paise: bPrice,
        test_count: tids.length,
        test_ids: tids,
        question_count: totalQs,
        unique_bought: paidStudents.size,
        revenue_paise: paidStudents.size * bPrice,
        refund_paise: refundedStudents.size * bPrice,
        unique_attempted: attStudents.size,
        unique_submitted: subStudents.size,
        attempt_count: totalAtt,
        in_progress_count: totalInProg,
        completion_rate: totalAtt > 0 ? Math.round((totalSub / totalAtt) * 100) : 0,
        best_score: bestScore,
      };
    });

    return NextResponse.json({ tests: enriched, bundle_analytics: bundleAnalytics, summary });
  } catch (err) {
    return handleMtRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin:${admin.userId}`, 60, MT_RATE_LIMITS.admin);

    const body = createTestSchema.parse(await request.json());

    if (body.starts_at && body.ends_at && new Date(body.ends_at) <= new Date(body.starts_at)) {
      throw new MtApiError('INVALID_WINDOW', 'End time must be after start time.', 400);
    }

    const db = getMtServiceDb();
    const { data, error } = await db
      .from('mt_tests')
      .insert({
        ...body,
        status: 'draft',
        created_by: admin.userId,
      })
      .select('id, slug, title, status')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new MtApiError('DUPLICATE_SLUG', 'A mock test with this slug already exists.', 409);
      }
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    await writeMtAuditLog(admin.userId, 'create_test', 'mt_tests', data.id as string, {
      slug: data.slug,
      title: data.title,
    });

    return NextResponse.json({ test: data }, { status: 201 });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
