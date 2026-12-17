import type { Metadata } from 'next';
import { ContactForm } from '@/components/ContactForm';
import { PageHero } from '@/components/PageHero';
import { SocialCardsGrid } from '@/components/SocialCardsGrid';
import { getWebsiteSettings } from '@/lib/data';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Have a doubt about nursing subjects, study materials, or examinations? Contact MED MINDSET WITH LX or join our official channels.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const settings = await getWebsiteSettings();

  return (
    <>
      <PageHero
        badge="Contact Us / Have a Doubt"
        title="Have a Doubt?"
        highlight="We Are Here to Help."
        description="Have a question about nursing subjects, educational resources or our platform? Send us a message."
      />

      <section className="bg-white py-12 md:py-16">
        <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6">
          <div className="grid gap-4 rounded-2xl border border-[#D1FAE5] bg-[#EDF7F4] p-6 sm:grid-cols-3">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-[#095C47] uppercase">
                Organization
              </p>
              <p className="mt-1 text-sm font-bold text-[#0B1F3A]">{settings.site_name}</p>
              <p className="mt-0.5 text-xs text-[#486581]">Nursing Education & Online Mock Tests</p>
            </div>
            <div>
              <p className="text-[11px] font-bold tracking-wider text-[#095C47] uppercase">
                Support Email
              </p>
              <a
                href={`mailto:${settings.contact_email}`}
                className="mt-1 inline-block text-sm font-semibold text-[#0B1F3A] underline"
              >
                {settings.contact_email}
              </a>
              <p className="mt-0.5 text-xs text-[#486581]">Response within 24–48 hours</p>
            </div>
            <div>
              <p className="text-[11px] font-bold tracking-wider text-[#095C47] uppercase">
                {settings.contact_phone ? 'Phone & Location' : 'Location'}
              </p>
              {settings.contact_phone ? (
                <p className="mt-1 text-sm font-semibold text-[#0B1F3A]">{settings.contact_phone}</p>
              ) : null}
              <p className="mt-0.5 text-xs text-[#486581]">
                {settings.contact_location || 'India (Online Educational Platform)'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Send Your Message</h2>
            <p className="mt-1.5 text-sm text-[#486581]">
              Submissions are securely stored and reviewed by our team.
            </p>
            <div className="mt-6">
              <ContactForm />
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#0B1F3A]">
              Connect on Official Social Channels
            </h2>
            <p className="mt-1.5 mb-5 text-sm text-[#486581]">
              Join the MED MINDSET WITH LX learning community across YouTube, Instagram, and WhatsApp.
            </p>
            <SocialCardsGrid
              youtubeUrl={settings.youtube_url}
              instagramUrl={settings.instagram_url}
              whatsappUrl={settings.whatsapp_url}
            />
          </div>
        </div>
      </section>
    </>
  );
}
