import { MtResultClient } from '@/components/mt/MtResultClient';

export const dynamic = 'force-dynamic';

export default async function MtResultPage({
  params,
}: {
  params: Promise<{ slug: string; attemptId: string }>;
}) {
  const { slug, attemptId } = await params;

  return (
    <main className="min-h-screen bg-[#F4F8FB] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <MtResultClient slug={slug} attemptId={attemptId} />
      </div>
    </main>
  );
}
