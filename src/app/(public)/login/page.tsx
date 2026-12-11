import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';
import { StudentLoginClient } from '@/components/StudentLoginClient';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Student Login',
  description:
    'Student portal preview for MED MINDSET WITH LX. Access learning account, examination history, and results in Phase 2.',
  alternates: { canonical: '/login' },
};

export default function StudentLoginPage() {
  return (
    <>
      <PageHero
        badge="Phase 2 Student Portal"
        title="Student"
        highlight="Login"
        description="Access your learning account, examination history and results. Student accounts will open when Phase 2 Mock Tests launch."
      />

      <section className="bg-white py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <StudentLoginClient />
        </div>
      </section>
    </>
  );
}
