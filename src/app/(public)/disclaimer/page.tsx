import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';
import { getLegalPageData } from '@/lib/data';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Disclaimer',
  description:
    'Educational disclaimer and official examination verification guidance for MED MINDSET WITH LX.',
  alternates: { canonical: '/disclaimer' },
};

export default async function DisclaimerPage() {
  const { document } = await getLegalPageData('disclaimer');

  return (
    <>
      <PageHero
        badge="Educational Notice"
        title="Educational"
        highlight="Disclaimer"
        description={document.intro}
        aside={
          <div className="rounded-xl border border-[#D1FAE5] bg-[#EDF7F4] px-4 py-2 text-xs text-[#095C47]">
            <span className="font-semibold">Last updated:</span> {document.lastUpdated}
          </div>
        }
      />

      <article className="bg-white py-12 md:py-16">
        <div className="mx-auto max-w-4xl space-y-5 px-4 sm:px-6">
          {document.sections.map((section) => (
            <section
              key={section.title}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6"
            >
              <h2 className="text-lg font-bold text-[#0B1F3A]">{section.title}</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#486581] sm:text-base">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </article>
    </>
  );
}
