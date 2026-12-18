import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireStudent } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';
import { getSiteUrl } from '@/lib/env';

const createOrderSchema = z
  .object({
    test_id: z.string().uuid(),
    phone: z.string().trim().optional(),
  })
  .strict();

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

    const { data: test } = await db
      .from('mt_tests')
      .select('id, slug, title, price_paise, payment_url, status')
      .eq('id', body.test_id)
      .maybeSingle();

    if (!test || test.status !== 'published') {
      throw new MtApiError('NOT_FOUND', 'Mock test is not available for purchase.', 404);
    }
    if (Number(test.price_paise) <= 0) {
      throw new MtApiError('FREE_TEST', 'This mock test is free and does not require payment.', 400);
    }

    // Prevent duplicate purchase
    const { data: existingAccess } = await db
      .from('mt_access')
      .select('revoked_at')
      .eq('student_id', student.studentId)
      .eq('test_id', body.test_id)
      .maybeSingle();

    if (existingAccess && existingAccess.revoked_at === null) {
      throw new MtApiError('ALREADY_OWNED', 'You already own this mock test.', 409);
    }

    // Reuse only a very recent pending order (within 20s) to block double-clicks;
    // older abandoned/interrupted sessions get a fresh Cashfree order so retries don't stick.
    const recentDupCutoffIso = new Date(Date.now() - 20 * 1000).toISOString();
    const { data: pendingOrder } = await db
      .from('mt_orders')
      .select('id, payment_session_id, expires_at')
      .eq('student_id', student.studentId)
      .eq('test_id', body.test_id)
      .eq('status', 'pending')
      .gt('created_at', recentDupCutoffIso)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (pendingOrder?.payment_session_id) {
      return NextResponse.json({
        order_id: pendingOrder.id,
        payment_session_id: pendingOrder.payment_session_id,
        fallback_payment_url: test.payment_url || null,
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
      return NextResponse.json({
        order_id: null,
        payment_session_id: null,
        fallback_payment_url:
          test.payment_url || 'https://payments.cashfree.com/forms?code=MEDMINDSETWITHLX',
      });
    }

    const orderId = `mm_${crypto.randomBytes(12).toString('hex')}`;
    const amountPaise = Number(test.price_paise);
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
        order_note: `Mock test: ${test.slug}`,
      }),
    });

    const cfJson = (await cfRes.json()) as {
      cf_order_id?: string;
      payment_session_id?: string;
      message?: string;
    };

    if (!cfRes.ok || !cfJson.payment_session_id) {
      // Fall back gracefully to the configured Cashfree Payment Form URL
      console.warn(
        JSON.stringify({
          event: 'cashfree_order_create_fallback',
          status: cfRes.status,
          message: cfJson.message || 'Order API unavailable',
        })
      );
      return NextResponse.json({
        order_id: null,
        payment_session_id: null,
        fallback_payment_url:
          test.payment_url || 'https://payments.cashfree.com/forms?code=MEDMINDSETWITHLX',
      });
    }

    const { error: insErr } = await db.from('mt_orders').insert({
      id: orderId,
      student_id: student.studentId,
      test_id: test.id,
      amount_paise: amountPaise,
      original_amount_paise: amountPaise,
      discount_paise: 0,
      purchase_type: 'single',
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
        test_id: test.id,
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
      fallback_payment_url:
        test.payment_url || 'https://payments.cashfree.com/forms?code=MEDMINDSETWITHLX',
    });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
