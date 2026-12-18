import { NextResponse, type NextRequest } from 'next/server';
import { MtApiError } from '@/lib/mt/errors';
import { MT_RATE_LIMITS, checkMtRateLimit, getClientIp } from '@/lib/mt/rate-limit';
import {
  MockExamError,
  getMockMeritList,
  getMockTestBySlug,
  saveMockAttemptProgress,
  startOrResumeMockAttempt,
  submitMockAttempt,
} from '@/lib/mock-exam';

const DEFAULT_SLUG = 'gims-mock-1';

export async function GET(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    await checkMtRateLimit(`legacy_mock_get:${ip}`, 60, MT_RATE_LIMITS.publicList, {
      skipDb: true,
    });
    const url = new URL(request.url);
    const slug = url.searchParams.get('slug') || DEFAULT_SLUG;

    if (url.searchParams.get('ranks') === '1') {
      const attemptId = url.searchParams.get('attemptId') || '';
      const withCity = url.searchParams.get('details') !== '0';
      const merit = await getMockMeritList(slug, attemptId, withCity);
      return NextResponse.json(merit, {
        status: 200,
        headers: {
          'cache-control': attemptId
            ? 'no-store'
            : 'public, s-maxage=15, stale-while-revalidate=30',
        },
      });
    }

    const test = await getMockTestBySlug(slug);
    if (!test) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Mock exam is not initialized in Supabase yet. Run migration 006_mock_exam_system.sql.',
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        test: {
          id: test.id,
          slug: test.slug,
          title: test.title,
          examTitle: test.exam_title,
          tagline: test.tagline,
          section: test.section,
          note: test.note,
          durationMin: test.duration_minutes,
          durationMs: test.duration_minutes * 60 * 1000,
          plus: test.plus_marks,
          minus: test.minus_marks,
          total: test.questions.length,
        },
        // Strip answer key `a` before submission
        questions: test.questions.map(({ q, o }) => ({ q, o })),
        open: test.is_open,
        needsCode: Boolean(test.access_code),
        oneAttempt: test.one_attempt,
      },
      {
        status: 200,
        headers: {
          'cache-control': 'public, s-maxage=30, stale-while-revalidate=60',
        },
      }
    );
  } catch (err) {
    if (err instanceof MtApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status, headers: err.headers });
    }
    if (err instanceof MockExamError) {
      return NextResponse.json({ error: err.message, ...(err.extra ?? {}) }, { status: err.status });
    }
    return NextResponse.json({ error: 'Failed to load mock exam.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    await checkMtRateLimit(`legacy_mock_post:${ip}`, 60, MT_RATE_LIMITS.attemptSync, {
      skipDb: true,
    });
    const body = (await request.json()) as Record<string, unknown>;
    const slug = typeof body.slug === 'string' && body.slug ? body.slug : DEFAULT_SLUG;
    const action = body.action;

    if (action === 'start') {
      const payload = await startOrResumeMockAttempt(slug, body);
      return NextResponse.json(payload, { status: 200 });
    }

    if (action === 'save') {
      if (typeof body.attemptId !== 'string' || !body.attemptId) {
        return NextResponse.json({ error: 'Missing attemptId.' }, { status: 400 });
      }
      const payload = await saveMockAttemptProgress(slug, body.attemptId, body.answers);
      return NextResponse.json(payload, { status: 200 });
    }

    if (action === 'submit') {
      if (typeof body.attemptId !== 'string' || !body.attemptId) {
        return NextResponse.json({ error: 'Missing attemptId.' }, { status: 400 });
      }
      const payload = await submitMockAttempt(slug, body.attemptId, body.answers);
      return NextResponse.json(payload, { status: 200 });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err) {
    if (err instanceof MtApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status, headers: err.headers });
    }
    if (err instanceof MockExamError) {
      return NextResponse.json({ error: err.message, ...(err.extra ?? {}) }, { status: err.status });
    }
    return NextResponse.json({ error: 'Request failed.' }, { status: 500 });
  }
}
