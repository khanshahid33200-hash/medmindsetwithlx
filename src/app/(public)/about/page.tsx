import type { Metadata } from 'next';
import Image from 'next/image';
import { PageHero } from '@/components/PageHero';
import { SectionHeading } from '@/components/SectionHeading';
import { SocialCardsGrid } from '@/components/SocialCardsGrid';
import { getAboutPageData } from '@/lib/data';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn about MED MINDSET WITH LX led by Laxman Sir, our nursing education mission, vision, and subjects taught.',
  alternates: { canonical: '/about' },
};

export default async function AboutPage() {
  const { settings, intro, founder, whatWeTeach, mission, vision } =
    await getAboutPageData();

  return (
    <>
      <PageHero
        badge="Platform Overview"
        title="About"
        highlight="MED MINDSET WITH LX"
        description={intro.paragraphs[0] || ''}
        actions={[
          { label: 'Explore PDFs →', href: '/pdfs', variant: 'primary' },
          { label: 'Latest Videos', href: '/videos', variant: 'secondary' },
        ]}
      />

      {/* Platform Narrative */}
      {intro.paragraphs.length > 1 ? (
        <section className="border-b border-slate-200 bg-white py-10 md:py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-5 md:grid-cols-2">
              {intro.paragraphs.slice(1).map((p, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 text-sm leading-relaxed text-[#486581] sm:text-base"
                >
                  {p}
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Meet Laxman Sir (Circular Mint Portrait + Credential Pills matching Homepage) */}
      <section className="border-b border-slate-200 bg-white py-14 md:py-16">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-[380px] overflow-hidden rounded-3xl border border-white/90 bg-[#FAF9F6] p-4 pb-0 shadow-[0_20px_50px_-15px_rgba(7,20,38,0.12)]">
              {founder.photoUrl ? (
                <div className="relative aspect-square w-full">
                  <Image
                    src={founder.photoUrl}
                    alt={`${founder.name} — ${founder.designation}`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 380px"
                    className="object-contain object-bottom drop-shadow-[0_12px_24px_rgba(7,20,38,0.14)]"
                  />
                </div>
              ) : (
                <div className="flex aspect-square w-full flex-col items-center justify-center p-8 text-center">
                  <Image
                    src={settings.logo_url || '/logo.png'}
                    alt={settings.site_name}
                    width={220}
                    height={55}
                    className="h-11 w-auto object-contain"
                  />
                  <p className="mt-4 text-lg font-bold text-[#071426]">{founder.name}</p>
                  <p className="text-xs font-semibold text-[#0B6E53]">{founder.designation}</p>
                </div>
              )}

              <div className="-mx-4 mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E2DC] bg-white px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-[#071426]">{founder.name}</p>
                  <p className="text-[11px] font-medium text-[#0B6E53]">{founder.designation}</p>
                </div>
                <div className="rounded-lg bg-[#071426] px-3 py-1.5 text-right text-white">
                  <p className="text-[11px] font-bold text-[#E7D4A5]">AIR 3 • RML Lucknow</p>
                  <p className="text-[10px] font-medium text-slate-200">
                    8 Govt. Exams Cleared
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <span className="inline-flex items-center rounded-full bg-[#EDF7F4] px-3 py-1 text-xs font-semibold text-[#095C47] uppercase">
              About the Founder
            </span>
            <h2 className="mt-3 text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
              {founder.heading}
            </h2>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <span className="rounded-full border border-[#BFE3D8] bg-[#EDF7F4] px-3.5 py-1 text-xs font-semibold text-[#095C47]">
                {founder.examsClearedLabel}
              </span>
              <span className="rounded-full border border-slate-200 bg-[#F8FAFC] px-3.5 py-1 text-xs font-semibold text-[#0B1F3A]">
                {founder.airLabel}
              </span>
            </div>

            <div className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#486581] sm:text-base">
              {founder.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* What We Teach (Mint Highlight Panel matching Test Series strip) */}
      <section className="bg-white py-10 md:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="rounded-2xl border border-[#D1FAE5] bg-[#EDF7F4] px-5 py-10 sm:px-8">
            <SectionHeading
              title={whatWeTeach.heading}
              subtitle="Comprehensive coverage across government nursing exams, core clinical subjects, non-nursing aptitude, and previous year paper analysis."
              centered
            />

            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {whatWeTeach.groups.map((group) => (
                <div
                  key={group.code}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0B1F3A] text-xs font-bold text-white">
                      {group.code}
                    </span>
                    <h3 className="text-base font-bold text-[#0B1F3A] sm:text-lg">
                      {group.title}
                    </h3>
                  </div>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#243B53]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="border-b border-slate-200 bg-white py-10 md:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading title="Our Purpose & Direction" centered />
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-7">
              <span className="inline-flex rounded-full bg-[#0D7A5F] px-3 py-1 text-[11px] font-bold text-white uppercase">
                Mission
              </span>
              <h3 className="mt-3 text-xl font-bold text-[#0B1F3A]">{mission.heading}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#486581] sm:text-base">
                {mission.body}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-7">
              <span className="inline-flex rounded-full bg-[#0B1F3A] px-3 py-1 text-[11px] font-bold text-white uppercase">
                Vision
              </span>
              <h3 className="mt-3 text-xl font-bold text-[#0B1F3A]">{vision.heading}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#486581] sm:text-base">
                {vision.body}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Follow Our Journey */}
      <section className="bg-white py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-[#0B1F3A]">Follow Our Journey</h2>
              <p className="mt-1.5 text-sm text-[#486581]">
                Stay connected with MED MINDSET WITH LX for lectures, study updates, and community
                discussions.
              </p>
            </div>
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
