import { MtResultClient } from '@/components/mt/MtResultClient';

export const dynamic = 'force-dynamic';

export default async function MtResultPage({
  params,
}: {
  params: Promise<{ slug: string; attemptId: string }>;
}) {
  const { slug, attemptId } = await params;

  return (
    <section className="py-8 md:py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <MtResultClient slug={slug} attemptId={attemptId} />
      </div>
    </section>
  );
}
