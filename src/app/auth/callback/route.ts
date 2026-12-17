import { NextResponse, type NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createServiceSupabaseClient } from '@/lib/supabase/service';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const rawNext = request.nextUrl.searchParams.get('next') || '/mock-tests';
  const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/mock-tests';

  if (code) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase.auth.exchangeCodeForSession(code);
      const user = data?.user;
      if (user) {
        const serviceDb = createServiceSupabaseClient();
        if (serviceDb) {
          const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
          const fullName = String(
            meta.full_name || meta.name || user.email?.split('@')[0] || 'Student'
          ).trim();
          const avatarUrl = typeof meta.avatar_url === 'string' ? meta.avatar_url : null;

          await serviceDb
            .from('mt_student_profiles')
            .upsert(
              {
                student_id: user.id,
                email: user.email ?? '',
                full_name: fullName,
                avatar_url: avatarUrl,
                consent_accepted_at: new Date().toISOString(),
              },
              { onConflict: 'student_id', ignoreDuplicates: false }
            );
        }
      }
    }
  }

  return NextResponse.redirect(new URL(safeNext, request.url));
}
