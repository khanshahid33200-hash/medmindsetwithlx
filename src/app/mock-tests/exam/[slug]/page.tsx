import { MtExamEngine } from '@/components/mt/MtExamEngine';

export const dynamic = 'force-dynamic';

export default async function MtExamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <main className="min-h-screen bg-[#ECEFF3] px-2 py-3 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-6xl">
        <MtExamEngine slug={slug} />
      </div>
    </main>
  );
}
