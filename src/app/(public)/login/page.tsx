import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';
import { StudentLoginClient } from '@/components/StudentLoginClient';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Student Login',
  description:
    'Sign in with Google to access MED MINDSET WITH LX mock tests, saved exam sessions, official ranks, and scorecards.',
  alternates: { canonical: '/login' },
};

interface StudentLoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function StudentLoginPage({ searchParams }: StudentLoginPageProps) {
  const { next } = await searchParams;
  const nextPath = next && next.startsWith('/') && !next.startsWith('//') ? next : '/mock-tests';

  return (
    <>
      <PageHero
        badge="Student Portal"
        title="Student"
        highlight="Login"
        description="Sign in with your Google account to take timed mock tests, resume from any device, and track your official rank."
      />

      <section className="py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <StudentLoginClient nextPath={nextPath} />
        </div>
      </section>
    </>
  );
}
