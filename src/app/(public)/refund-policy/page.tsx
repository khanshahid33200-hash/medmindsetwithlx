import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { getWebsiteSettings } from '@/lib/data';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Refunds & Cancellations',
  description:
    'Refund and cancellation policy for MED MINDSET WITH LX online mock tests and digital educational services (INR).',
  alternates: { canonical: '/refund-policy' },
};

export default async function RefundPolicyPage() {
  const settings = await getWebsiteSettings();

  const sections = [
    {
      title: '1. Digital Access Policy',
      body: `${settings.site_name} offers digital online mock tests priced in Indian Rupees (INR). Because access to digital exam content is provisioned immediately upon confirmation of payment, purchases are generally non-refundable once the mock test has been unlocked and started.`,
    },
    {
      title: '2. Eligible Refund Cases',
      body: 'You are eligible for a full refund in INR in the following cases: (a) Duplicate payment was charged for the same mock test and student account; or (b) Your payment succeeded (debited from your bank/UPI) but test access failed to unlock within 24 hours despite contacting support.',
    },
    {
      title: '3. Cancellations',
      body: 'If you drop out of the Cashfree checkout page before completing payment, no order is fulfilled and no cancellation fee applies. Once an order is paid and digital access is granted, it cannot be cancelled.',
    },
    {
      title: '4. Refund Processing Timeline',
      body: 'Approved refunds are initiated within 48 hours of verification and credited back to your original payment method (UPI, debit/credit card, or net banking) in INR within 5–7 business days, subject to your bank’s processing schedule.',
    },
    {
      title: '5. How to Request a Refund',
      body: `Email ${settings.contact_email} or submit a message on our Contact Us page with your Google account email, Cashfree Payment/Order ID, transaction date, and mobile number.`,
    },
  ];

  return (
    <>
      <PageHero
        badge="Billing & Support"
        title="Refunds &"
        highlight="Cancellations"
        description="Transparent refund and cancellation rules for digital mock test purchases in INR (₹)."
        aside={
          <div className="rounded-xl border border-[#D1FAE5] bg-[#EDF7F4] px-4 py-2 text-xs text-[#095C47]">
            <span className="font-semibold">Refund Timeline:</span> 5–7 Business Days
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

          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-[#486581]">
            Need help with a payment or unlock?{' '}
            <Link href="/contact" className="font-semibold text-[#0D7A5F] underline">
              Contact Support →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
