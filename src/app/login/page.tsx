import type { Metadata } from 'next';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { StudentLoginClient } from '@/components/StudentLoginClient';
import { getWebsiteSettings } from '@/lib/data';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Student Login | MED MINDSET WITH LX',
  description:
    'Sign in with Google to access your MED MINDSET WITH LX Student Dashboard, mock tests, study materials, and rankings.',
};

export default async function StandaloneStudentLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error_description?: string }>;
}) {
  const [{ next, error_description }, settings, supabase] = await Promise.all([
    searchParams,
    getWebsiteSettings(),
    createServerSupabaseClient(),
  ]);

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const target = next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
      redirect(target);
    }
  }

  const nextPath = next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F4F8FB] px-4 py-12">
      <div className="mb-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          <Image
            src="/logo.png"
            alt={settings.site_name}
            width={56}
            height={56}
            priority
            className="h-full w-full object-contain"
          />
        </div>
        <h1 className="mt-3 text-xl font-extrabold tracking-tight text-[#0B1F3A]">
          {settings.site_name}
        </h1>
        <p className="mt-1 text-xs font-medium text-[#0D7A5F]">Student Portal</p>
      </div>

      <StudentLoginClient nextPath={nextPath} initialError={error_description} />
    </main>
  );
}
