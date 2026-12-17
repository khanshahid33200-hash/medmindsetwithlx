import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';
import { MtStudentDashboard } from '@/components/mt/MtStudentDashboard';
import { getActiveAnnouncements, getPublishedPdfResources } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Student Dashboard',
  description:
    'Access your mock tests, resume active exams, review scorecards, check official rankings, and manage your profile.',
  alternates: { canonical: '/dashboard' },
};

export default async function StudentDashboardPage() {
  const [announcements, pdfResources] = await Promise.all([
    getActiveAnnouncements(),
    getPublishedPdfResources(),
  ]);

  return (
    <>
      <PageHero
        badge="Student Portal"
        title="Student"
        highlight="Dashboard"
        description="Manage your mock tests, resume exams, track official ranks, and access study materials."
      />

      <section className="py-8 md:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <MtStudentDashboard announcements={announcements} pdfResources={pdfResources} />
        </div>
      </section>
    </>
  );
}
