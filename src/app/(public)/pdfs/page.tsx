import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';
import { PdfLibraryClient } from '@/components/PdfLibraryClient';
import { getPublishedPdfResources } from '@/lib/data';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Study Materials & PDFs',
  description:
    'Access nursing notes, pharmacology materials, community health notes, previous year papers, and NORCET preparation PDFs.',
  alternates: { canonical: '/pdfs' },
};

export default async function PdfsPage() {
  const resources = await getPublishedPdfResources();

  return (
    <>
      <PageHero
        badge="Digital Resource Library"
        title="Study Materials and"
        highlight="PDF Resources"
        description="Access educational notes, nursing study materials, examination guidelines and useful preparation resources. Documents open securely via verified Google Drive links."
        actions={[
          { label: 'Watch YouTube Classes →', href: '/videos', variant: 'primary' },
          { label: 'Ask a Doubt', href: '/contact', variant: 'secondary' },
        ]}
      />

      <section className="bg-white py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <PdfLibraryClient resources={resources} />
        </div>
      </section>
    </>
  );
}
