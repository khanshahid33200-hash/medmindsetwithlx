import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';
import { MockRankListClient } from '@/components/mock-exam/MockRankListClient';

export const revalidate = 60;

interface MockRankPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ attemptId?: string }>;
}

export async function generateMetadata({ params }: MockRankPageProps): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: 'Live Merit Rank List',
    description: 'Live merit leaderboard and student rankings for MED MINDSET WITH LX mock tests.',
    alternates: { canonical: `/mock-tests/${slug}/ranks` },
  };
}

export default async function MockRankPage({ params, searchParams }: MockRankPageProps) {
  const { slug } = await params;
  const { attemptId } = await searchParams;

  return (
    <>
      <PageHero
        badge="Merit Leaderboard"
        title="Live Rank"
        highlight="List"
        description="Real-time student merit standings ranked by first completed attempt score and time taken."
        actions={[
          { label: 'Take / Resume Test →', href: `/mock-tests/${slug}`, variant: 'primary' },
          { label: 'All Mock Tests', href: '/mock-tests', variant: 'secondary' },
        ]}
      />

      <section className="py-10 md:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <MockRankListClient slug={slug} initialAttemptId={attemptId || ''} />
        </div>
      </section>
    </>
  );
}
