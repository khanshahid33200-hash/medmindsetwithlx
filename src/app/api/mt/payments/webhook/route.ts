import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getMtServiceDb } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { grantStudentOrderAccess, grantStudentTestAccess } from '@/lib/mt/payments';

const MAX_WEBHOOK_BYTES = 64 * 1024;

function verifyCashfreeSignature(
  rawBody: string,
  timestamp: string | null,
  signature: string | null,
  secret: string
): boolean {
  if (!timestamp || !signature) return false;
  const computed = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}${rawBody}`)
    .digest('base64');

  const a = Buffer.from(computed, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function normalizePhone(raw: unknown): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return /^[6-9]\d{9}$/.test(digits) ? digits : '';
}

export async function POST(request: NextRequest) {
  try {
    const secret = process.env.CASHFREE_SECRET_KEY;
    if (!secret) {
      throw new MtApiError('WEBHOOK_NOT_CONFIGURED', 'CASHFREE_SECRET_KEY is not configured.', 503);
    }

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_WEBHOOK_BYTES) {
      throw new MtApiError('PAYLOAD_TOO_LARGE', 'Webhook payload exceeds 64 KB.', 413);
    }

    const timestamp = request.headers.get('x-webhook-timestamp');
    const signature = request.headers.get('x-webhook-signature');

    if (!verifyCashfreeSignature(rawBody, timestamp, signature, secret)) {
      console.warn(JSON.stringify({ event: 'cashfree_webhook_signature_failed' }));
      return NextResponse.json(
        { error: { code: 'INVALID_SIGNATURE', message: 'Invalid webhook signature.' } },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    const eventType = String(payload.type || 'PAYMENT_WEBHOOK');
    const data = (payload.data ?? {}) as Record<string, unknown>;
    const order = (data.order ?? {}) as Record<string, unknown>;
    const payment = (data.payment ?? {}) as Record<string, unknown>;
    const customer = (
      data.customer_details ??
      order.customer_details ??
      {}
    ) as Record<string, unknown>;

    const refund = (data.refund ?? {}) as Record<string, unknown>;
    const cfPaymentId = String(
      payment.cf_payment_id || data.cf_payment_id || refund.cf_payment_id || order.order_id || ''
    ).trim();
    const ourOrderId = String(
      order.order_id || refund.order_id || data.order_id || ''
    ).trim() || null;
    const paymentStatus = String(
      payment.payment_status || order.order_status || data.order_status || ''
    ).toUpperCase();
    const refundStatus = String(refund.refund_status || '').toUpperCase();

    const eventKey = refund.cf_refund_id
      ? `${eventType}:${String(refund.cf_refund_id)}`
      : cfPaymentId
        ? `${eventType}:${cfPaymentId}`
        : `${eventType}:${timestamp || Date.now()}`;

    const db = getMtServiceDb();

    const { data: existingEvent } = await db
      .from('mt_webhook_events')
      .select('event_key, processed_at')
      .eq('event_key', eventKey)
      .maybeSingle();

    if (existingEvent?.processed_at) {
      return NextResponse.json({ ok: true, duplicate: true }, { status: 200 });
    }

    await db.from('mt_webhook_events').upsert(
      {
        event_key: eventKey,
        type: eventType,
        order_id: ourOrderId,
        payload: {
          type: eventType,
          payment_status: paymentStatus,
          cf_payment_id: cfPaymentId,
        },
      },
      { onConflict: 'event_key' }
    );

    const isPaid =
      paymentStatus === 'SUCCESS' ||
      paymentStatus === 'PAID' ||
      eventType === 'PAYMENT_SUCCESS_WEBHOOK' ||
      eventType === 'PAYMENT_FORM_ORDER_WEBHOOK';

    const amountRupees = Number(
      payment.payment_amount ?? order.order_amount ?? data.order_amount ?? 0
    );
    const amountPaise = Math.max(0, Math.round(amountRupees * 100));

    // 1. Check if this matches a specific mt_orders row (PG Order Checkout)
    if (ourOrderId) {
      const { data: mtOrder } = await db
        .from('mt_orders')
        .select('id, student_id, test_id, bundle_id, purchase_type, amount_paise, status')
        .eq('id', ourOrderId)
        .maybeSingle();

      if (mtOrder) {
        if (eventType === 'REFUND_STATUS_WEBHOOK' || refundStatus === 'SUCCESS') {
          if (refundStatus === 'SUCCESS') {
            const refundRupees = Number(refund.refund_amount ?? 0);
            const refundPaise = Math.max(0, Math.round(refundRupees * 100));
            const isFullRefund = refundPaise >= Number(mtOrder.amount_paise);
            await db
              .from('mt_orders')
              .update({
                status: isFullRefund ? 'refunded' : 'partially_refunded',
                refund_amount_paise: refundPaise,
                refunded_at: String(
                  refund.processed_at || refund.created_at || new Date().toISOString()
                ),
              })
              .eq('id', mtOrder.id);

            if (isFullRefund) {
              await db
                .from('mt_access')
                .update({ revoked_at: new Date().toISOString() })
                .eq('student_id', mtOrder.student_id as string)
                .eq('test_id', mtOrder.test_id as string);
            }
          }
        } else if (isPaid) {
          if (amountPaise !== Number(mtOrder.amount_paise)) {
            await db.from('mt_audit_logs').insert({
              action: 'failed_amount_mismatch',
              entity: 'mt_orders',
              entity_id: mtOrder.id as string,
              meta: { expected: mtOrder.amount_paise, received: amountPaise, cfPaymentId },
            });
          } else {
            await db
              .from('mt_orders')
              .update({
                status: 'paid',
                cf_payment_id: cfPaymentId || null,
                payment_method: String(payment.payment_group || 'Cashfree'),
                paid_at: new Date().toISOString(),
              })
              .eq('id', mtOrder.id);

            await grantStudentOrderAccess({
              studentId: mtOrder.student_id as string,
              testId: mtOrder.test_id as string,
              bundleId: (mtOrder.bundle_id as string | null) ?? null,
              purchaseType: (mtOrder.purchase_type as string | null) ?? null,
              orderId: mtOrder.id as string,
            });
          }
        } else if (paymentStatus === 'FAILED') {
          await db
            .from('mt_orders')
            .update({ status: 'failed' })
            .eq('id', mtOrder.id)
            .in('status', ['pending', 'failed']);
        }

        await db
          .from('mt_webhook_events')
          .update({ processed_at: new Date().toISOString() })
          .eq('event_key', eventKey);

        return NextResponse.json({ ok: true }, { status: 200 });
      }
    }

    // 2. Payment Form / Verified Payments webhook flow (matches student by email or phone)
    if ((eventType === 'REFUND_STATUS_WEBHOOK' || refundStatus === 'SUCCESS') && refundStatus === 'SUCCESS' && cfPaymentId) {
      await db
        .from('mt_verified_payments')
        .update({ status: 'refunded' })
        .eq('cf_payment_id', cfPaymentId);
    }

    if (isPaid && cfPaymentId) {
      const customerEmail = String(customer.customer_email || customer.email || '')
        .trim()
        .toLowerCase();
      const customerPhone = normalizePhone(customer.customer_phone || customer.phone);

      let matchedStudentId: string | null = null;
      if (customerEmail) {
        const { data: byEmail } = await db
          .from('mt_student_profiles')
          .select('student_id')
          .ilike('email', customerEmail)
          .maybeSingle();
        matchedStudentId = (byEmail?.student_id as string | undefined) ?? null;
      }
      if (!matchedStudentId && customerPhone) {
        const { data: byPhone } = await db
          .from('mt_student_profiles')
          .select('student_id')
          .eq('phone', customerPhone)
          .maybeSingle();
        matchedStudentId = (byPhone?.student_id as string | undefined) ?? null;
      }

      await db.from('mt_verified_payments').upsert(
        {
          cf_payment_id: cfPaymentId,
          cf_order_id: ourOrderId,
          customer_email: customerEmail || null,
          customer_phone: customerPhone || null,
          amount_paise: amountPaise,
          currency: String(payment.payment_currency || order.order_currency || 'INR'),
          form_code: 'MEDMINDSETWITHLX',
          student_id: matchedStudentId,
          status: 'paid',
        },
        { onConflict: 'cf_payment_id', ignoreDuplicates: true }
      );

      if (matchedStudentId) {
        const { data: paidTests } = await db
          .from('mt_tests')
          .select('id, price_paise')
          .eq('status', 'published')
          .gt('price_paise', 0);

        for (const t of paidTests ?? []) {
          if (amountPaise >= Number(t.price_paise)) {
            await grantStudentTestAccess({
              studentId: matchedStudentId,
              testId: t.id as string,
              accessSource: 'single',
            });
          }
        }
      }
    }

    await db
      .from('mt_webhook_events')
      .update({ processed_at: new Date().toISOString() })
      .eq('event_key', eventKey);

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
