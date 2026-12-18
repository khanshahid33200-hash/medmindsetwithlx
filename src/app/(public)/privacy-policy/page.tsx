import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';
import { getLegalPageData } from '@/lib/data';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for MED MINDSET WITH LX educational website.',
  alternates: { canonical: '/privacy-policy' },
};

export default async function PrivacyPolicyPage() {
  const { document } = await getLegalPageData('privacy_policy');

  return (
    <>
      <PageHero
        badge="Legal & Privacy"
        title="Privacy"
        highlight="Policy"
        description={document.intro}
        aside={
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs text-[#486581]">
            <span className="font-semibold text-[#0B1F3A]">Last updated:</span>{' '}
            {document.lastUpdated}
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

          <section className="rounded-xl border border-[#BFE3D8] bg-[#EDF7F4] p-6">
            <h2 className="text-lg font-bold text-[#0B1F3A]">
              Google AdSense &amp; Third-Party Advertising Disclosure
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#486581] sm:text-base">
              Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s
              prior visits to this website or other websites. Google&apos;s use of advertising
              cookies enables it and its partners to serve ads to users based on their visit to this
              site and/or other sites on the Internet. Users may opt out of personalized advertising
              by visiting{' '}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0D7A5F] underline"
              >
                Google Ads Settings
              </a>{' '}
              or{' '}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0D7A5F] underline"
              >
                YourAdChoices
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </>
  );
}
