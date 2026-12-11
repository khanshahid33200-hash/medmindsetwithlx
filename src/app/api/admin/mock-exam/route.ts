import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSuperAdmin } from '@/lib/auth';
import { getMockTestBySlug, revalidateMockExam } from '@/lib/mock-exam';
import { createServiceSupabaseClient } from '@/lib/supabase/service';

const DEFAULT_SLUG = 'gims-mock-1';

export async function GET(request: NextRequest) {
  const admin = await getVerifiedSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const slug = new URL(request.url).searchParams.get('slug') || DEFAULT_SLUG;
  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  const test = await getMockTestBySlug(slug);
  if (!test) {
    return NextResponse.json(
      { initialized: false, error: 'Run 006_mock_exam_system.sql in Supabase first.' },
      { status: 200 }
    );
  }

  const { data: attempts } = await supabase
    .from('mock_test_attempts')
    .select(
      'id, student_name, phone, email, city, status, started_at, submitted_at, time_taken_ms, answered_count, correct_count, wrong_count, skipped_count, score, is_late'
    )
    .eq('test_id', test.id)
    .order('started_at', { ascending: false })
    .limit(500);

  return NextResponse.json({
    initialized: true,
    test: {
      id: test.id,
      slug: test.slug,
      title: test.title,
      duration_minutes: test.duration_minutes,
      plus_marks: test.plus_marks,
      minus_marks: test.minus_marks,
      total_questions: test.questions.length,
      is_open: test.is_open,
      access_code: test.access_code,
      one_attempt: test.one_attempt,
      show_review: test.show_review,
    },
    attempts: attempts ?? [],
  });
}

export async function POST(request: NextRequest) {
  const admin = await getVerifiedSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  const body = (await request.json()) as Record<string, unknown>;
  const slug = typeof body.slug === 'string' && body.slug ? body.slug : DEFAULT_SLUG;
  const action = body.action;

  const test = await getMockTestBySlug(slug);
  if (!test) {
    return NextResponse.json({ error: 'Mock test not found.' }, { status: 404 });
  }

  if (action === 'settings') {
    const updates = {
      is_open: typeof body.is_open === 'boolean' ? body.is_open : test.is_open,
      access_code:
        typeof body.access_code === 'string' ? body.access_code.trim().slice(0, 40) : test.access_code,
      one_attempt: typeof body.one_attempt === 'boolean' ? body.one_attempt : test.one_attempt,
      show_review: typeof body.show_review === 'boolean' ? body.show_review : test.show_review,
    };

    const { error } = await supabase.from('mock_tests').update(updates).eq('id', test.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateMockExam(slug);
    return NextResponse.json({ ok: true, settings: updates });
  }

  if (action === 'delete' && typeof body.id === 'string') {
    const { error } = await supabase
      .from('mock_test_attempts')
      .delete()
      .eq('id', body.id)
      .eq('test_id', test.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateMockExam(slug);
    return NextResponse.json({ ok: true });
  }

  if (action === 'clear' && body.confirm === 'DELETE') {
    const { error } = await supabase
      .from('mock_test_attempts')
      .delete()
      .eq('test_id', test.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateMockExam(slug);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
}
