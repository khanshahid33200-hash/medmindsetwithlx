import { MtLeaderboardClient } from '@/components/mt/MtLeaderboardClient';

export const dynamic = 'force-dynamic';

export default async function MtLeaderboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <section className="py-8 md:py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <MtLeaderboardClient slug={slug} />
      </div>
    </section>
  );
}
