import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { UpdatesClient } from '@/components/UpdatesClient';
import { getActiveAnnouncements } from '@/lib/data';

export const revalidate = 900;

export const metadata: Metadata = {
  title: 'Latest Nursing Updates & Notifications',
  description:
    'Recruitment notifications, examination updates, admit card notices, answer key analysis, and results from MED MINDSET WITH LX.',
  alternates: { canonical: '/updates' },
};

export default async function UpdatesPage() {
  const announcements = await getActiveAnnouncements();

  return (
    <>
      <PageHero
        badge="Nursing & Exam Bulletin"
        title="Latest Nursing Updates and"
        highlight="Notifications"
        description="Verified recruitment notifications, examination updates, admit cards, answer keys, and result announcements. Always verify official schedules directly with the respective authority."
        actions={[
          { label: 'Explore PDFs →', href: '/pdfs', variant: 'primary' },
          { label: 'Ask a Doubt', href: '/contact', variant: 'secondary' },
        ]}
      />

      <section className="bg-white py-12 md:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <UpdatesClient announcements={announcements} />

          <div className="mt-10 rounded-2xl border border-[#D1FAE5] bg-[#EDF7F4] p-5 text-xs leading-relaxed text-[#243B53]">
            <strong className="text-[#0B1F3A]">Verification Notice:</strong> Summaries published here
            are for educational awareness. Read our{' '}
            <Link href="/disclaimer" className="font-semibold text-[#095C47] underline">
              Educational Disclaimer
            </Link>{' '}
            before applying or appearing for any examination.
          </div>
        </div>
      </section>
    </>
  );
}
