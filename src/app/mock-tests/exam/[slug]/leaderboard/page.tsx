import { MtLeaderboardClient } from '@/components/mt/MtLeaderboardClient';

export const dynamic = 'force-dynamic';

export default async function MtLeaderboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <main className="min-h-screen bg-[#F4F8FB] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <MtLeaderboardClient slug={slug} />
      </div>
    </main>
  );
}
