import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { getWebsiteSettings } from '@/lib/data';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description:
    'Terms and Conditions for MED MINDSET WITH LX online nursing mock tests, digital study resources, and INR payments.',
  alternates: { canonical: '/terms-and-conditions' },
};

export default async function TermsAndConditionsPage() {
  const settings = await getWebsiteSettings();

  const sections = [
    {
      title: '1. Platform & Services Offered',
      body: `${settings.site_name} provides online nursing education resources, video lessons, study notes, and computer-based mock tests (for AIIMS NORCET, SGPGI, RML, KGMU, GIMS, RRB Nursing Superintendent, and related exams). All paid mock tests and digital practice series are priced in Indian Rupees (INR), starting from ₹10 INR per test unless marked free (₹0 INR).`,
    },
    {
      title: '2. Student Accounts & Access',
      body: 'Students sign in using Google OAuth. Access granted after successful INR payment is permanent for that purchased mock test and includes unlimited practice re-attempts, unless revoked due to a refund, chargeback, or violation of these terms.',
    },
    {
      title: '3. Examination & Ranking Rules',
      body: 'Only your first attempt started inside the official test window counts toward the official merit rank list. Subsequent attempts are marked as practice attempts. Closing the browser tab does not pause the server timer; when time expires, your last saved responses are automatically submitted and scored. Students are responsible for maintaining a stable internet connection and compatible device.',
    },
    {
      title: '4. Finality of Results & Key Corrections',
      body: 'Submitted scores are final, except when the administrator updates an official answer key or marks a question as bonus/dropped, in which case all affected attempts are re-scored automatically.',
    },
    {
      title: '5. Intellectual Property & Fair Use',
      body: 'All mock test questions, explanations, and study materials are the intellectual property of MED MINDSET WITH LX. Copying, scraping, redistributing, or commercially sharing test content without written permission is strictly prohibited. Suspicious activity may be logged and may result in access revocation.',
    },
    {
      title: '6. Payments & Refunds',
      body: 'All payments are processed securely in INR via Cashfree Payments. Please review our Refunds & Cancellations Policy for eligibility and processing timelines.',
    },
  ];

  return (
    <>
      <PageHero
        badge="Legal & Terms"
        title="Terms &"
        highlight="Conditions"
        description={`Rules governing the use of ${settings.site_name}, mock tests, and INR digital purchases.`}
        aside={
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs text-[#486581]">
            <span className="font-semibold text-[#0B1F3A]">Currency:</span> INR (₹)
          </div>
        }
      />

      <section className="bg-white py-12 md:py-16">
        <div className="mx-auto max-w-4xl space-y-5 px-4 sm:px-6">
          {sections.map((section) => (
            <article
              key={section.title}
              className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-7"
            >
              <h2 className="text-lg font-bold text-[#0B1F3A]">{section.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#486581]">{section.body}</p>
            </article>
          ))}

          <div className="rounded-2xl border border-[#D1FAE5] bg-[#EDF7F4] p-6 text-sm text-[#095C47]">
            Questions about these terms? Contact us at{' '}
            <a href={`mailto:${settings.contact_email}`} className="font-semibold underline">
              {settings.contact_email}
            </a>{' '}
            or via our{' '}
            <Link href="/contact" className="font-semibold underline">
              Contact Us
            </Link>{' '}
            page.
          </div>
        </div>
      </section>
    </>
  );
}
