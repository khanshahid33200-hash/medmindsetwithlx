import { MtExamEngine } from '@/components/mt/MtExamEngine';

export const dynamic = 'force-dynamic';

export default async function MtExamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <section className="py-8 md:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <MtExamEngine slug={slug} />
      </div>
    </section>
  );
}
