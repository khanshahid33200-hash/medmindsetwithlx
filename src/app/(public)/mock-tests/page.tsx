import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { SectionHeading } from '@/components/SectionHeading';
import { getVisibleTestSeries, getWebsiteSettings } from '@/lib/data';
import { getPublicMockTests } from '@/lib/mock-exam';
import { getPublishedMtTests } from '@/lib/mt/public';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Mock Tests',
  description:
    'Practice for nursing examinations including AIIMS NORCET, AIIMS CRE, SGPGI, RML, KGMU, and RRB Nursing Superintendent.',
  alternates: { canonical: '/mock-tests' },
};

export default async function MockTestsPage() {
  const [seriesList, settings, liveTests, mtTests] = await Promise.all([
    getVisibleTestSeries(),
    getWebsiteSettings(),
    getPublicMockTests(),
    getPublishedMtTests(),
  ]);

  const primaryTest = liveTests[0] ?? {
    id: 'gims-mock-1',
    slug: 'gims-mock-1',
    title: 'GIMS Mock Test – 1',
    exam_title: 'GIMS MOCK TEST – 1',
    tagline: 'GIMS, Greater Noida · Nursing & General Practice Paper',
    section: 'Nursing & General',
    note: 'Independent practice paper by Laxman Sir. Not an official GIMS publication.',
    duration_minutes: 120,
    plus_marks: 1,
    minus_marks: 0.25,
    is_open: true,
    question_count: 100,
  };

  return (
    <>
      <PageHero
        badge="Live Mock Tests & Test Series"
        title="Online Mock"
        highlight="Test Series"
        description="Attempt our 1st live timed nursing mock examination with instant scorecard, answer review, and live merit ranking."
        actions={[
          {
            label: `Start ${primaryTest.title} →`,
            href: `/mock-tests/exam/${primaryTest.slug}`,
            variant: 'primary',
          },
          {
            label: 'Student Dashboard',
            href: '/dashboard',
            variant: 'secondary',
          },
        ]}
      />

      {/* Featured Live Test #1 */}
      <section className="bg-white pt-10 pb-4 md:pt-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="rounded-3xl border border-[#BFE3D8] bg-gradient-to-br from-[#EDF7F4] via-white to-[#F4F8FB] p-6 shadow-md sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#0D7A5F] px-3 py-1 text-xs font-bold text-white">
                  Our 1st Live Test
                </span>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0B1F3A] ring-1 ring-slate-200">
                  {primaryTest.section}
                </span>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  primaryTest.is_open
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {primaryTest.is_open ? '● Live & Open' : 'Closed'}
              </span>
            </div>

            <div className="mt-4 grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
              <div>
                <h2 className="text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
                  {primaryTest.title}
                </h2>
                <p className="mt-2 text-sm text-[#486581]">{primaryTest.tagline}</p>
                <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold text-[#243B53]">
                  <span className="rounded-full bg-white px-3.5 py-1.5 ring-1 ring-slate-200">
                    {primaryTest.question_count} Questions
                  </span>
                  <span className="rounded-full bg-white px-3.5 py-1.5 ring-1 ring-slate-200">
                    {primaryTest.duration_minutes} Minutes
                  </span>
                  <span className="rounded-full bg-white px-3.5 py-1.5 ring-1 ring-slate-200">
                    +{primaryTest.plus_marks} / -{primaryTest.minus_marks} Marking
                  </span>
                  <span className="rounded-full bg-white px-3.5 py-1.5 ring-1 ring-slate-200">
                    ₹10 INR
                  </span>
                  <span className="rounded-full bg-white px-3.5 py-1.5 ring-1 ring-slate-200">
                    Auto-Save & Answer Key
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link
                  href={`/mock-tests/exam/${primaryTest.slug}`}
                  className="inline-flex items-center justify-center rounded-full bg-[#0D7A5F] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#095C47]"
                >
                  Start Mock Test (Login Required) →
                </Link>
                <Link
                  href={`/mock-tests/exam/${primaryTest.slug}/leaderboard`}
                  className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#0B1F3A] transition-colors hover:bg-slate-50"
                >
                  View Leaderboard
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {mtTests.length > 0 ? (
        <section className="bg-white py-6">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading
              title="Published Mock Tests"
              subtitle="Sign in with Google to take timed mock tests, auto-save progress, and view official rankings."
            />
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {mtTests.map((t) => (
                <article
                  key={t.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#EDF7F4] px-3 py-1 text-xs font-semibold text-[#095C47]">
                        {t.price_paise === 0
                          ? '₹0 INR (Free)'
                          : `₹${(t.price_paise / 100).toFixed(0)} INR`}
                      </span>
                      <span className="text-xs font-medium text-[#627D98]">
                        {t.question_count} Qs · {t.duration_min} min
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-[#0B1F3A]">{t.title}</h3>
                    {t.description ? (
                      <p className="mt-2 text-sm text-[#486581]">{t.description}</p>
                    ) : null}
                  </div>
                  <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                    <Link
                      href={`/mock-tests/exam/${t.slug}`}
                      className="flex-1 rounded-full bg-[#0D7A5F] px-4 py-2 text-center text-xs font-semibold text-white hover:bg-[#095C47]"
                    >
                      Start Test →
                    </Link>
                    <Link
                      href={`/mock-tests/exam/${t.slug}/leaderboard`}
                      className="rounded-full border border-slate-300 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                    >
                      Ranks
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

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
                          (series.status === 'coming_soon' ? '₹10 INR / Test (Upcoming)' : '₹10 INR / Test')}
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
          <div className="mb-8 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
            <h2 className="text-lg font-bold text-[#0B1F3A]">
              Educational Products &amp; Pricing (INR)
            </h2>
            <p className="mt-1 text-xs text-[#486581]">
              All online mock tests and digital practice papers are priced transparently in Indian
              Rupees (INR) with permanent test access and instant scorecards.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold text-[#095C47]">Single Mock Test Pass</p>
                <p className="mt-1 text-lg font-extrabold text-[#0B1F3A]">₹10 INR</p>
                <p className="mt-1 text-xs text-[#627D98]">
                  Timed CBT mock test, official rank list &amp; unlimited practice re-attempts.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold text-[#095C47]">GIMS Mock Test – 1</p>
                <p className="mt-1 text-lg font-extrabold text-[#0B1F3A]">₹10 INR</p>
                <p className="mt-1 text-xs text-[#627D98]">
                  100 MCQs · 120 minutes · Nursing &amp; General practice paper.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold text-[#095C47]">Study PDFs &amp; Video Classes</p>
                <p className="mt-1 text-lg font-extrabold text-[#0B1F3A]">₹0 INR (Free)</p>
                <p className="mt-1 text-xs text-[#627D98]">
                  Curated nursing notes, previous year papers &amp; YouTube classes.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-7 sm:p-9">
            <span className="inline-flex rounded-full bg-[#0D7A5F] px-3 py-1 text-xs font-semibold text-white uppercase">
              More Tests Coming Soon
            </span>
            <h2 className="mt-3 text-2xl font-bold text-[#0B1F3A]">
              New Subject-Wise & Full-Length Mock Tests Added Regularly
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#486581] sm:text-base">
              Start with our 1st live mock paper ({primaryTest.title}) above, check your standing
              on the Live Rank List, and join our WhatsApp community to get notified whenever new
              AIIMS NORCET, SGPGI, RML, or RRB mock tests go live.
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

      {mtTests.length > 0 ? (
        <section className="bg-white py-6">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading
              title="Published Mock Tests"
              subtitle="Sign in with Google to take timed mock tests, auto-save progress, and view official rankings."
            />
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {mtTests.map((t) => (
                <article
                  key={t.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#EDF7F4] px-3 py-1 text-xs font-semibold text-[#095C47]">
                        {t.price_paise === 0
                          ? '₹0 INR (Free)'
                          : `₹${(t.price_paise / 100).toFixed(0)} INR`}
                      </span>
                      <span className="text-xs font-medium text-[#627D98]">
                        {t.question_count} Qs · {t.duration_min} min
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-[#0B1F3A]">{t.title}</h3>
                    {t.description ? (
                      <p className="mt-2 text-sm text-[#486581]">{t.description}</p>
                    ) : null}
                  </div>
                  <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                    <Link
                      href={`/mock-tests/exam/${t.slug}`}
                      className="flex-1 rounded-full bg-[#0D7A5F] px-4 py-2 text-center text-xs font-semibold text-white hover:bg-[#095C47]"
                    >
                      Start Test →
                    </Link>
                    <Link
                      href={`/mock-tests/exam/${t.slug}/leaderboard`}
                      className="rounded-full border border-slate-300 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                    >
                      Ranks
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
