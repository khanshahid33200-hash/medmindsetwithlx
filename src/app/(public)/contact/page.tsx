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
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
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
