import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getMtServiceDb, requireAdmin, writeMtAuditLog } from '@/lib/mt/auth';
import { MtApiError, handleMtRouteError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit } from '@/lib/mt/rate-limit';

const createOfferSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(500).optional(),
  price_inr: z.coerce.number().min(1).max(100000),
  test_ids: z.array(z.string().uuid()).min(1, 'Select at least 1 test'),
  status: z.enum(['draft', 'published', 'closed']).default('published'),
});

const updateOfferSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(500).optional(),
  price_inr: z.coerce.number().min(1).max(100000).optional(),
  test_ids: z.array(z.string().uuid()).min(1).optional(),
  status: z.enum(['draft', 'published', 'closed']).optional(),
});

function toSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'offer'}-${suffix}`;
}

export async function GET() {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin_offers:${admin.userId}`, 60, MT_RATE_LIMITS.admin, {
      skipDb: true,
    });

    const db = getMtServiceDb();
    const [{ data: bundles, error }, { data: links }, { data: tests }] = await Promise.all([
      db
        .from('mt_bundles')
        .select('id, slug, title, description, price_paise, status, created_at')
        .order('created_at', { ascending: false })
        .limit(100),
      db.from('mt_bundle_tests').select('bundle_id, test_id'),
      db.from('mt_tests').select('id, title, price_paise, status'),
    ]);

    if (error) {
      throw new MtApiError('DB_ERROR', error.message, 500);
    }

    const testMap = new Map(
      (tests ?? []).map((t) => [
        t.id as string,
        {
          id: t.id as string,
          title: (t.title as string) || 'Mock Test',
          price_paise: Number(t.price_paise ?? 0),
        },
      ])
    );

    const linksByBundle = new Map<string, string[]>();
    for (const l of links ?? []) {
      const bid = l.bundle_id as string;
      const arr = linksByBundle.get(bid) ?? [];
      arr.push(l.test_id as string);
      linksByBundle.set(bid, arr);
    }

    const offers = (bundles ?? []).map((b) => {
      const testIds = linksByBundle.get(b.id as string) ?? [];
      return {
        ...b,
        price_paise: Number(b.price_paise ?? 0),
        test_ids: testIds,
        tests: testIds
          .map((tid) => testMap.get(tid))
          .filter((x): x is NonNullable<typeof x> => Boolean(x)),
      };
    });

    return NextResponse.json({ offers });
  } catch (err) {
    return handleMtRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin_offers_w:${admin.userId}`, 60, MT_RATE_LIMITS.admin, {
      skipDb: true,
    });

    const body = createOfferSchema.parse(await request.json());
    const db = getMtServiceDb();
    const pricePaise = Math.round(body.price_inr * 100);
    const uniqueTestIds = Array.from(new Set(body.test_ids));

    const { data: bundle, error } = await db
      .from('mt_bundles')
      .insert({
        slug: toSlug(body.title),
        title: body.title,
        description: body.description || null,
        price_paise: pricePaise,
        status: body.status,
      })
      .select('id, slug, title, description, price_paise, status, created_at')
      .single();

    if (error || !bundle) {
      throw new MtApiError('DB_ERROR', error?.message || 'Failed to create offer.', 500);
    }

    const { error: linkErr } = await db.from('mt_bundle_tests').insert(
      uniqueTestIds.map((tid) => ({
        bundle_id: bundle.id as string,
        test_id: tid,
      }))
    );

    if (linkErr) {
      await db.from('mt_bundles').delete().eq('id', bundle.id as string);
      throw new MtApiError('DB_ERROR', linkErr.message, 500);
    }

    await writeMtAuditLog(admin.userId, 'create_offer', 'mt_bundles', bundle.id as string, {
      title: body.title,
      price_paise: pricePaise,
      test_ids: uniqueTestIds,
    });

    return NextResponse.json({ ok: true, offer: bundle }, { status: 201 });
  } catch (err) {
    return handleMtRouteError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin_offers_w:${admin.userId}`, 60, MT_RATE_LIMITS.admin, {
      skipDb: true,
    });

    const body = updateOfferSchema.parse(await request.json());
    const db = getMtServiceDb();

    const patch: Record<string, unknown> = {};
    if (body.title !== undefined) patch.title = body.title;
    if (body.description !== undefined) patch.description = body.description || null;
    if (body.price_inr !== undefined) patch.price_paise = Math.round(body.price_inr * 100);
    if (body.status !== undefined) patch.status = body.status;

    if (Object.keys(patch).length > 0) {
      const { error } = await db.from('mt_bundles').update(patch).eq('id', body.id);
      if (error) throw new MtApiError('DB_ERROR', error.message, 500);
    }

    if (body.test_ids) {
      const uniqueTestIds = Array.from(new Set(body.test_ids));
      await db.from('mt_bundle_tests').delete().eq('bundle_id', body.id);
      const { error: linkErr } = await db.from('mt_bundle_tests').insert(
        uniqueTestIds.map((tid) => ({
          bundle_id: body.id,
          test_id: tid,
        }))
      );
      if (linkErr) throw new MtApiError('DB_ERROR', linkErr.message, 500);
    }

    await writeMtAuditLog(admin.userId, 'update_offer', 'mt_bundles', body.id, patch);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleMtRouteError(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    await checkMtRateLimit(`admin_offers_w:${admin.userId}`, 60, MT_RATE_LIMITS.admin, {
      skipDb: true,
    });

    const id = new URL(request.url).searchParams.get('id')?.trim();
    if (!id) throw new MtApiError('VALIDATION_ERROR', 'Missing offer id.', 400);

    const db = getMtServiceDb();
    const { error } = await db.from('mt_bundles').delete().eq('id', id);
    if (error) throw new MtApiError('DB_ERROR', error.message, 500);

    await writeMtAuditLog(admin.userId, 'delete_offer', 'mt_bundles', id, {});
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleMtRouteError(err);
  }
}
