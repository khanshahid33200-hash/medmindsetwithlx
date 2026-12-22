import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';
import { getSiteUrl } from '@/lib/env';

const createOrderSchema = z
  .object({
    test_id: z.string().uuid().optional(),
    bundle_id: z.string().uuid().optional(),
    phone: z.string().trim().optional(),
  })
  .strict()
  .refine((v) => Boolean(v.test_id || v.bundle_id), {
    message: 'Either test_id or bundle_id is required.',
  });

function normalizePhone(raw: unknown): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return /^[6-9]\d{9}$/.test(digits) ? digits : '';
}

export async function POST(request: NextRequest) {
  try {
    const student = await requireStudent();
    await checkMtRateLimit(`pay_create:${student.studentId}`, 60, MT_RATE_LIMITS.paymentsCreate);

    const body = createOrderSchema.parse(await request.json());
    const db = getMtServiceDb();

    let purchaseType: 'single' | 'bundle' = 'single';
    let targetTestId = body.test_id ?? '';
    let targetBundleId: string | null = null;
    let amountPaise = 0;
    let orderNote = '';

    if (body.bundle_id) {
      purchaseType = 'bundle';
      targetBundleId = body.bundle_id;
      const [{ data: bundle }, { data: bTests }] = await Promise.all([
        db
          .from('mt_bundles')
          .select('id, slug, title, price_paise, status')
          .eq('id', body.bundle_id)
          .maybeSingle(),
        db
          .from('mt_bundle_tests')
          .select('test_id')
          .eq('bundle_id', body.bundle_id),
      ]);

      const bundleTestIds = Array.from(
        new Set((bTests ?? []).map((row) => row.test_id as string).filter(Boolean))
      );
      if (!bundle || bundle.status !== 'published' || bundleTestIds.length === 0) {
        throw new MtApiError('NOT_FOUND', 'Offer is not available for purchase.', 404);
      }
      if (Number(bundle.price_paise) <= 0) {
        throw new MtApiError('FREE_TEST', 'This offer has no payable price.', 400);
      }

      const { data: ownedRows } = await db
        .from('mt_access')
        .select('test_id')
        .eq('student_id', student.studentId)
        .in('test_id', bundleTestIds)
        .is('revoked_at', null);

      if ((ownedRows ?? []).length >= bundleTestIds.length) {
        throw new MtApiError('ALREADY_OWNED', 'You already own all tests in this offer.', 409);
      }

      targetTestId = bundleTestIds[0];
      amountPaise = Number(bundle.price_paise);
      orderNote = `Offer: ${bundle.slug}`;
    } else {
      const { data: test } = await db
        .from('mt_tests')
        .select('id, slug, title, category, price_paise, payment_url, status')
        .eq('id', targetTestId)
        .maybeSingle();

      if (!test || test.status !== 'published') {
        throw new MtApiError('NOT_FOUND', 'Mock test is not available for purchase.', 404);
      }
      if (test.category === 'NORCET PYQ') {
        throw new MtApiError(
          'BUNDLE_ONLY',
          'NORCET Previous Year Papers are available only through the NORCET PYQ Bundle.',
          400
        );
      }
      if (Number(test.price_paise) <= 0) {
        throw new MtApiError('FREE_TEST', 'This mock test is free and does not require payment.', 400);
      }

      const { data: existingAccess } = await db
        .from('mt_access')
        .select('revoked_at')
        .eq('student_id', student.studentId)
        .eq('test_id', targetTestId)
        .maybeSingle();

      if (existingAccess && existingAccess.revoked_at === null) {
        throw new MtApiError('ALREADY_OWNED', 'You already own this mock test.', 409);
      }

      amountPaise = Number(test.price_paise);
      orderNote = `Mock test: ${test.slug}`;
    }

    // Reuse only a very recent pending order (within 20s) to block double-clicks;
    // older abandoned/interrupted sessions get a fresh Cashfree order so retries don't stick.
    const recentDupCutoffIso = new Date(Date.now() - 20 * 1000).toISOString();
    let pendingQuery = db
      .from('mt_orders')
      .select('id, payment_session_id, expires_at')
      .eq('student_id', student.studentId)
      .eq('status', 'pending')
      .gt('created_at', recentDupCutoffIso)
      .order('created_at', { ascending: false })
      .limit(1);

    pendingQuery = targetBundleId
      ? pendingQuery.eq('bundle_id', targetBundleId)
      : pendingQuery.eq('test_id', targetTestId).eq('purchase_type', 'single');

    const { data: pendingOrder } = await pendingQuery.maybeSingle();

    if (pendingOrder?.payment_session_id) {
      return NextResponse.json({
        order_id: pendingOrder.id,
        payment_session_id: pendingOrder.payment_session_id,
      });
    }

    // Ensure valid 10-digit Indian mobile number for Cashfree
    const { data: profile } = await db
      .from('mt_student_profiles')
      .select('phone')
      .eq('student_id', student.studentId)
      .maybeSingle();

    const phone = normalizePhone(body.phone || profile?.phone);
    if (!phone) {
      throw new MtApiError(
        'PHONE_REQUIRED',
        'Please enter a valid 10-digit mobile number to proceed with Cashfree payment.',
        400
      );
    }

    if (body.phone && phone !== profile?.phone) {
      await db
        .from('mt_student_profiles')
        .upsert(
          {
            student_id: student.studentId,
            email: student.email,
            full_name: student.fullName,
            phone,
          },
          { onConflict: 'student_id' }
        );
    }

    const appId = process.env.CASHFREE_APP_ID;
    const secretKey = process.env.CASHFREE_SECRET_KEY;
    const apiVersion = process.env.CASHFREE_API_VERSION || '2026-01-01';
    const baseUrl =
      process.env.CASHFREE_ENV === 'sandbox'
        ? 'https://sandbox.cashfree.com/pg'
        : 'https://api.cashfree.com/pg';

    if (!appId || !secretKey) {
      throw new MtApiError(
        'PAYMENT_GATEWAY_NOT_CONFIGURED',
        'Cashfree API keys are not configured on the server.',
        503
      );
    }

    const orderId = `mm_${crypto.randomBytes(12).toString('hex')}`;
    const amountRupees = Number((amountPaise / 100).toFixed(2));
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const siteUrl = getSiteUrl();

    const cfRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-client-id': appId,
        'x-client-secret': secretKey,
        'x-api-version': apiVersion,
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: amountRupees,
        order_currency: 'INR',
        customer_details: {
          customer_id: student.studentId,
          customer_phone: phone,
          customer_email: student.email || undefined,
          customer_name: student.fullName || 'Student',
        },
        order_meta: {
          return_url: `${siteUrl}/dashboard?order_id={order_id}`,
        },
        order_expiry_time: expiresAt,
        order_note: orderNote,
      }),
    });

    const cfJson = (await cfRes.json()) as {
      cf_order_id?: string;
      payment_session_id?: string;
      message?: string;
    };

    if (!cfRes.ok || !cfJson.payment_session_id) {
      console.error(
        JSON.stringify({
          event: 'cashfree_order_create_failed',
          status: cfRes.status,
          message: cfJson.message || 'Order API unavailable',
        })
      );
      throw new MtApiError(
        'CASHFREE_ORDER_FAILED',
        cfJson.message || 'Could not initialize Cashfree payment. Please try again.',
        502
      );
    }

    const { error: insErr } = await db.from('mt_orders').insert({
      id: orderId,
      student_id: student.studentId,
      test_id: targetTestId,
      bundle_id: targetBundleId,
      amount_paise: amountPaise,
      original_amount_paise: amountPaise,
      discount_paise: 0,
      purchase_type: purchaseType,
      payment_gateway: 'cashfree',
      status: 'pending',
      cf_order_id: cfJson.cf_order_id ? String(cfJson.cf_order_id) : null,
      payment_session_id: cfJson.payment_session_id,
      expires_at: expiresAt,
    });

    if (insErr) {
      // Fallback if 013 columns are not yet applied
      const { error: fallbackInsErr } = await db.from('mt_orders').insert({
        id: orderId,
        student_id: student.studentId,
        test_id: targetTestId,
        amount_paise: amountPaise,
        status: 'pending',
        cf_order_id: cfJson.cf_order_id ? String(cfJson.cf_order_id) : null,
        payment_session_id: cfJson.payment_session_id,
        expires_at: expiresAt,
      });
      if (fallbackInsErr) {
        throw new MtApiError('DB_ERROR', `Failed to save order: ${fallbackInsErr.message}`, 500);
      }
    }

    return NextResponse.json({
      order_id: orderId,
      payment_session_id: cfJson.payment_session_id,
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
