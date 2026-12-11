import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';
import { MockExamClient } from '@/components/mock-exam/MockExamClient';

export const revalidate = 3600;

interface MockExamPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: MockExamPageProps): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: slug === 'gims-mock-1' ? 'GIMS Mock Test – 1' : 'Live Mock Test',
    description:
      'Attempt the timed nursing officer & staff nurse mock examination with auto-save, scorecard, answer key review, and live merit rank list.',
    alternates: { canonical: `/mock-tests/${slug}` },
  };
}

export default async function MockExamPage({ params }: MockExamPageProps) {
  const { slug } = await params;

  return (
    <>
      <PageHero
        badge="Live Mock Examination"
        title="MED MINDSET"
        highlight="Mock Test"
        description="Timed computer-based practice examination by Laxman Sir with automatic progress saving, instant scorecard, answer review, and live merit ranking."
        actions={[
          { label: 'Live Rank List →', href: `/mock-tests/${slug}/ranks`, variant: 'primary' },
          { label: 'All Mock Tests', href: '/mock-tests', variant: 'secondary' },
        ]}
      />

      <section className="py-10 md:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <MockExamClient slug={slug} />
        </div>
      </section>
    </>
  );
}
