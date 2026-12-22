import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireAdmin, writeMtAuditLog } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { grantStudentOrderAccess, grantStudentTestAccess } from '@/lib/mt/payments';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('grant_access'),
    student_id: z.string().uuid(),
    test_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('activate_bought_test'),
    student_id: z.string().uuid(),
    test_id: z.string().uuid(),
    order_id: z.string().min(1).max(120).optional(),
  }),
  z.object({
    action: z.literal('grant_bundle_free'),
    student_id: z.string().uuid(),
    bundle_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('activate_bought_bundle'),
    student_id: z.string().uuid(),
    bundle_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('revoke_bundle_access'),
    student_id: z.string().uuid(),
    bundle_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('revoke_access'),
    student_id: z.string().uuid(),
    test_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('block'),
    student_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('unblock'),
    student_id: z.string().uuid(),
  }),
]);

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin_students:${admin.userId}`, 60, MT_RATE_LIMITS.admin, {
      skipDb: true,
    });

    const url = new URL(request.url);
    const page = Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1);
    const q = (url.searchParams.get('q') || '').trim();
    const pageSize = 25;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const db = getMtServiceDb();

    let query = db
      .from('mt_student_profiles')
      .select('student_id, student_code, full_name, email, phone, city, created_at', {
        count: 'exact',
      })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (q) {
      const safe = q.replace(/[,%()]/g, ' ').trim();
      if (safe) {
        query = query.or(
          `full_name.ilike.%${safe}%,email.ilike.%${safe}%,phone.ilike.%${safe}%,city.ilike.%${safe}%,student_code.ilike.%${safe}%`
        );
      }
    }

    const [{ data: students, error, count }, { data: tests }, { data: bundles }, { data: bLinks }, authUsersRes] =
      await Promise.all([
        query,
        db
          .from('mt_tests')
          .select('id, title, category, price_paise, status')
          .order('created_at', { ascending: false })
          .limit(100),
        db
          .from('mt_bundles')
          .select('id, title, price_paise, status')
          .order('created_at', { ascending: false })
          .limit(50),
        db.from('mt_bundle_tests').select('bundle_id, test_id'),
        db.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      ]);

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    const studentIds = (students ?? []).map((s) => s.student_id as string);
    const accessByStudent = new Map<string, string[]>();
    if (studentIds.length > 0) {
      const { data: accRows } = await db
        .from('mt_access')
        .select('student_id, test_id, revoked_at')
        .in('student_id', studentIds)
        .is('revoked_at', null);

      for (const a of accRows ?? []) {
        const sid = a.student_id as string;
        const arr = accessByStudent.get(sid) ?? [];
        arr.push(a.test_id as string);
        accessByStudent.set(sid, arr);
      }
    }

    const bannedSet = new Set<string>();
    const nowMs = Date.now();
    for (const u of authUsersRes?.data?.users ?? []) {
      const bu = (u as { banned_until?: string | null }).banned_until;
      if (bu && new Date(bu).getTime() > nowMs) {
        bannedSet.add(u.id);
      }
    }

    const enriched = (students ?? []).map((s) => {
      const sid = s.student_id as string;
      return {
        student_id: sid,
        student_code: (s.student_code as string | null) || `LX-${sid.slice(0, 8).toUpperCase()}`,
        full_name: (s.full_name as string | null) || 'Student',
        email: (s.email as string | null) || '',
        phone: (s.phone as string | null) ?? null,
        city: (s.city as string | null) ?? null,
        created_at: s.created_at as string,
        is_blocked: bannedSet.has(sid),
        unlocked_test_ids: accessByStudent.get(sid) ?? [],
      };
    });

    const bundleTestIdsMap = new Map<string, string[]>();
    for (const l of bLinks ?? []) {
      const bid = l.bundle_id as string;
      const arr = bundleTestIdsMap.get(bid) ?? [];
      arr.push(l.test_id as string);
      bundleTestIdsMap.set(bid, arr);
    }

    return NextResponse.json({
      students: enriched,
      tests: (tests ?? []).filter((t) => t.category !== 'NORCET PYQ'),
      all_tests: tests ?? [],
      bundles: (bundles ?? []).map((b) => ({
        ...b,
        test_ids: bundleTestIdsMap.get(b.id as string) ?? [],
      })),
      page,
      pageSize,
      total: count ?? enriched.length,
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin_students_act:${admin.userId}`, 60, MT_RATE_LIMITS.admin, {
      skipDb: true,
    });

    const body = actionSchema.parse(await request.json());
    const db = getMtServiceDb();

    if (body.action === 'grant_access') {
      await grantStudentTestAccess({
        studentId: body.student_id,
        testId: body.test_id,
        accessSource: 'admin',
      });
      await writeMtAuditLog(admin.userId, 'grant_free_access', 'mt_access', body.student_id, {
        test_id: body.test_id,
      });
      return NextResponse.json({ ok: true, message: 'Free access granted.' });
    }

    if (body.action === 'activate_bought_test') {
      const nowIso = new Date().toISOString();
      let resolvedOrderId = body.order_id ?? null;

      if (resolvedOrderId) {
        await db
          .from('mt_orders')
          .update({
            status: 'paid',
            paid_at: nowIso,
            payment_gateway: 'Cashfree (Admin Activated)',
          })
          .eq('id', resolvedOrderId)
          .eq('student_id', body.student_id);
      } else {
        const { data: existingOrders } = await db
          .from('mt_orders')
          .select('id, status')
          .eq('student_id', body.student_id)
          .eq('test_id', body.test_id)
          .order('created_at', { ascending: false })
          .limit(5);

        const paidOrder = (existingOrders ?? []).find((o) => o.status === 'paid');
        if (paidOrder) {
          resolvedOrderId = paidOrder.id as string;
        } else {
          const latestPending = (existingOrders ?? [])[0];
          if (latestPending) {
            resolvedOrderId = latestPending.id as string;
            await db
              .from('mt_orders')
              .update({
                status: 'paid',
                paid_at: nowIso,
                payment_gateway: 'Cashfree (Admin Activated)',
              })
              .eq('id', resolvedOrderId);
          } else {
            const newOrderId = `mm_admin_${crypto.randomBytes(10).toString('hex')}`;
            const { data: insertedOrder, error: insErr } = await db
              .from('mt_orders')
              .insert({
                id: newOrderId,
                student_id: body.student_id,
                test_id: body.test_id,
                amount_paise: 1000,
                status: 'paid',
                payment_gateway: 'Admin Activated',
                paid_at: nowIso,
              })
              .select('id')
              .single();
            if (insErr) throw new MtApiError('DB_ERROR', insErr.message, 500);
            resolvedOrderId = insertedOrder.id as string;
          }
        }
      }

      await grantStudentTestAccess({
        studentId: body.student_id,
        testId: body.test_id,
        orderId: resolvedOrderId,
        accessSource: 'single',
      });
      await writeMtAuditLog(admin.userId, 'activate_bought_test', 'mt_access', body.student_id, {
        test_id: body.test_id,
        order_id: resolvedOrderId,
      });
      return NextResponse.json({
        ok: true,
        message: 'Paid test activated and unlocked for student.',
      });
    }

    if (
      body.action === 'grant_bundle_free' ||
      body.action === 'activate_bought_bundle' ||
      body.action === 'revoke_bundle_access'
    ) {
      const [{ data: bundle }, { data: bTests }] = await Promise.all([
        db
          .from('mt_bundles')
          .select('id, title, price_paise')
          .eq('id', body.bundle_id)
          .maybeSingle(),
        db.from('mt_bundle_tests').select('test_id').eq('bundle_id', body.bundle_id),
      ]);

      const testIds = Array.from(
        new Set((bTests ?? []).map((r) => r.test_id as string).filter(Boolean))
      );
      if (!bundle || testIds.length === 0) {
        throw new MtApiError('NOT_FOUND', 'Bundle or included tests not found.', 404);
      }

      if (body.action === 'revoke_bundle_access') {
        await db
          .from('mt_access')
          .update({ revoked_at: new Date().toISOString() })
          .eq('student_id', body.student_id)
          .in('test_id', testIds);
        await writeMtAuditLog(admin.userId, 'revoke_bundle_access', 'mt_access', body.student_id, {
          bundle_id: bundle.id,
          test_count: testIds.length,
        });
        return NextResponse.json({
          ok: true,
          message: `Revoked bundle "${bundle.title}" (${testIds.length} tests).`,
        });
      }

      if (body.action === 'grant_bundle_free') {
        await grantStudentOrderAccess({
          studentId: body.student_id,
          testId: testIds[0],
          bundleId: bundle.id as string,
          purchaseType: 'bundle',
          orderId: null,
          accessSource: 'admin',
        });
        await writeMtAuditLog(admin.userId, 'grant_bundle_free', 'mt_access', body.student_id, {
          bundle_id: bundle.id,
          test_count: testIds.length,
        });
        return NextResponse.json({
          ok: true,
          message: `Free access granted for bundle "${bundle.title}" (${testIds.length} tests).`,
        });
      }

      // activate_bought_bundle: mark/insert paid order and unlock all included tests
      const nowIso = new Date().toISOString();
      const { data: existingOrders } = await db
        .from('mt_orders')
        .select('id, status')
        .eq('student_id', body.student_id)
        .eq('bundle_id', bundle.id as string)
        .order('created_at', { ascending: false })
        .limit(5);

      let resolvedOrderId: string;
      const paidOrder = (existingOrders ?? []).find((o) => o.status === 'paid');
      if (paidOrder) {
        resolvedOrderId = paidOrder.id as string;
      } else if (existingOrders && existingOrders[0]) {
        resolvedOrderId = existingOrders[0].id as string;
        await db
          .from('mt_orders')
          .update({
            status: 'paid',
            paid_at: nowIso,
            payment_gateway: 'Cashfree (Admin Activated)',
          })
          .eq('id', resolvedOrderId);
      } else {
        resolvedOrderId = `mm_admin_${crypto.randomBytes(10).toString('hex')}`;
        const { error: insErr } = await db.from('mt_orders').insert({
          id: resolvedOrderId,
          student_id: body.student_id,
          test_id: testIds[0],
          bundle_id: bundle.id as string,
          amount_paise: Number(bundle.price_paise ?? 0),
          original_amount_paise: Number(bundle.price_paise ?? 0),
          discount_paise: 0,
          purchase_type: 'bundle',
          status: 'paid',
          payment_gateway: 'Admin Activated',
          paid_at: nowIso,
        });
        if (insErr) throw new MtApiError('DB_ERROR', insErr.message, 500);
      }

      await grantStudentOrderAccess({
        studentId: body.student_id,
        testId: testIds[0],
        bundleId: bundle.id as string,
        purchaseType: 'bundle',
        orderId: resolvedOrderId,
      });
      await writeMtAuditLog(admin.userId, 'activate_bought_bundle', 'mt_access', body.student_id, {
        bundle_id: bundle.id,
        order_id: resolvedOrderId,
        test_count: testIds.length,
      });
      return NextResponse.json({
        ok: true,
        message: `Paid bundle "${bundle.title}" activated (${testIds.length} tests unlocked).`,
      });
    }

    if (body.action === 'revoke_access') {
      await db
        .from('mt_access')
        .update({ revoked_at: new Date().toISOString() })
        .eq('student_id', body.student_id)
        .eq('test_id', body.test_id);
      await writeMtAuditLog(admin.userId, 'revoke_access', 'mt_access', body.student_id, {
        test_id: body.test_id,
      });
      return NextResponse.json({ ok: true, message: 'Test access revoked.' });
    }

    if (body.action === 'block') {
      const { error } = await db.auth.admin.updateUserById(body.student_id, {
        ban_duration: '876000h',
      });
      if (error) throw new MtApiError('AUTH_ERROR', error.message, 500);
      await writeMtAuditLog(admin.userId, 'block_student', 'auth_users', body.student_id, {});
      return NextResponse.json({ ok: true, message: 'Student blocked.' });
    }

    const { error } = await db.auth.admin.updateUserById(body.student_id, {
      ban_duration: 'none',
    });
    if (error) throw new MtApiError('AUTH_ERROR', error.message, 500);
    await writeMtAuditLog(admin.userId, 'unblock_student', 'auth_users', body.student_id, {});
    return NextResponse.json({ ok: true, message: 'Student unblocked.' });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
