import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { SectionHeading } from '@/components/SectionHeading';
import { getVisibleTestSeries, getWebsiteSettings } from '@/lib/data';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Mock Tests',
  description:
    'Practice for nursing examinations including AIIMS NORCET, AIIMS CRE, SGPGI, RML, KGMU, and RRB Nursing Superintendent.',
  alternates: { canonical: '/mock-tests' },
};

export default async function MockTestsPage() {
  const [seriesList, settings] = await Promise.all([
    getVisibleTestSeries(),
    getWebsiteSettings(),
  ]);

  return (
    <>
      <PageHero
        badge="Phase 2 Test Platform Preview"
        title="Online Mock"
        highlight="Test Series"
        description="Practice for nursing examinations with structured test series designed around important examination topics."
        actions={[
          { label: 'Explore Study PDFs →', href: '/pdfs', variant: 'primary' },
          { label: 'Watch YouTube Classes', href: '/videos', variant: 'secondary' },
        ]}
      />

      <section className="bg-white py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="rounded-2xl border border-[#D1FAE5] bg-[#EDF7F4] px-5 py-10 sm:px-8">
            <SectionHeading
              title="Prepare. Practice. Perform."
              subtitle="Explore upcoming nursing officer and staff nurse test series tracks."
              centered
            />

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {seriesList.map((series) => (
                <article
                  key={series.id}
                  id={series.slug}
                  className="flex scroll-mt-28 flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#EDF7F4] px-3 py-1 text-xs font-semibold text-[#095C47]">
                        {series.category}
                      </span>
                      <span className="rounded-full bg-[#0B1F3A] px-3 py-0.5 text-[11px] font-semibold text-white">
                        {series.access_info ||
                          (series.status === 'coming_soon' ? 'Coming Soon' : 'Available')}
                      </span>
                    </div>

                    <h3 className="mt-3.5 text-lg font-bold text-[#0B1F3A]">{series.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#486581]">
                      {series.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between text-xs text-[#627D98]">
                      <span>{series.tests_count_label || 'Nursing Officer Preparation'}</span>
                      <span className="font-semibold text-[#0B1F3A]">
                        {series.status === 'coming_soon' ? 'Coming Soon' : 'Open'}
                      </span>
                    </div>
                    {series.external_url ? (
                      <a
                        href={series.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-[#0D7A5F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#095C47]"
                      >
                        Open External Test Link ↗
                      </a>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white pb-14 md:pb-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-7 sm:p-9">
            <span className="inline-flex rounded-full bg-[#0B1F3A] px-3 py-1 text-xs font-semibold text-white uppercase">
              Coming Soon — Phase 2
            </span>
            <h2 className="mt-3 text-2xl font-bold text-[#0B1F3A]">
              Interactive Mock Examination Engine Launching in Phase 2
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#486581] sm:text-base">
              Timed mock attempts, answer key review, and student performance analytics are reserved
              for Phase 2 of MED MINDSET WITH LX. In the meantime, explore our PDF study notes,
              YouTube MCQ discussions, and community updates.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/pdfs"
                className="rounded-full bg-[#0D7A5F] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#095C47]"
              >
                Explore Study PDFs →
              </Link>
              <a
                href={settings.whatsapp_url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#BFE3D8] bg-[#EDF7F4] px-5 py-2.5 text-sm font-semibold text-[#095C47] hover:bg-[#E0F2EC]"
              >
                Get Launch Alerts on WhatsApp ↗
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
