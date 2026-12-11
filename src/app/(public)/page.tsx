import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { VideoCard, formatPublishedDate } from '@/components/VideoCard';
import { getHomePageData } from '@/lib/data';
import { getSiteUrl } from '@/lib/env';
import { maybeAutoSyncVideos } from '@/lib/youtube';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getHomePageData();
  return {
    title: settings.seo_title,
    description: settings.seo_description,
    alternates: {
      canonical: '/',
    },
  };
}

function splitHeroHeading(heading: string): { main: string; highlight: string | null } {
  const trimmed = heading.trim();
  const target = 'Your Success.';
  if (trimmed.endsWith(target)) {
    return {
      main: trimmed.slice(0, trimmed.length - target.length).trim(),
      highlight: target,
    };
  }
  return { main: trimmed, highlight: null };
}

function WhyPointIcon({ index }: { index: number }) {
  const paths = [
    'M12 15l-3.5 2 1-4L6 10l4-.5L12 6l2 3.5 4 .5-3.5 3 1 4z',
    'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2',
    'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z',
    'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
    'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0',
    'M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4',
  ];
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[index % paths.length]} />
    </svg>
  );
}

export default async function HomePage() {
  let data = await getHomePageData();
  const didSync = await maybeAutoSyncVideos(data.settings.last_youtube_sync_at);
  if (didSync) {
    data = await getHomePageData(true);
  }
  const {
    settings,
    hero,
    whyChooseUs,
    community,
    categories,
    latestVideos,
    featuredVideos,
    communityAwarenessVideos,
    testSeries,
    announcements,
  } = data;

  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));
  const isPrimaryExternal = hero.primaryButtonHref.startsWith('http');
  const { main: headingMain, highlight: headingHighlight } = splitHeroHeading(hero.heading);

  const organizationLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: settings.site_name,
    description: settings.seo_description,
    url: getSiteUrl(),
    founder: {
      '@type': 'Person',
      name: 'Laxman Sir',
    },
    sameAs: [settings.youtube_url, settings.instagram_url],
    email: settings.contact_email,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd) }}
      />

      {/* SECTION 1: HERO SECTION */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-[#F8FAFC] via-white to-[#ECFDF5]">
        {/* Subtle medical cross watermark */}
        <div className="pointer-events-none absolute top-8 right-10 hidden text-[#0D7A5F]/10 lg:block" aria-hidden="true">
          <svg width="110" height="110" viewBox="0 0 64 64" fill="currentColor">
            <rect x="24" y="6" width="16" height="52" rx="4" />
            <rect x="6" y="24" width="52" height="16" rx="4" />
          </svg>
        </div>

        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center rounded-full bg-[#0D7A5F] px-3.5 py-1 text-[11px] font-bold tracking-wider text-white uppercase">
              {hero.eyebrow}
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl lg:text-[2.9rem] lg:leading-[1.12]">
              {headingMain}
              {headingHighlight ? (
                <>
                  {' '}
                  <span className="text-[#0D7A5F]">{headingHighlight}</span>
                </>
              ) : null}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#486581] sm:text-lg">
              {hero.description}
            </p>

            {hero.teacherBrief ? (
              <div className="mt-5 max-w-xl rounded-xl border border-[#D1FAE5] bg-white/80 p-4 shadow-2xs backdrop-blur-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold tracking-wide text-[#095C47] uppercase">
                      About Laxman Sir
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#243B53] sm:text-sm">
                      {hero.teacherBrief}
                    </p>
                  </div>
                  <Link
                    href="/about"
                    className="shrink-0 text-xs font-semibold text-[#0D7A5F] hover:underline"
                  >
                    Read bio →
                  </Link>
                </div>
              </div>
            ) : null}

            <div className="mt-7 flex flex-wrap items-center gap-4">
              {isPrimaryExternal ? (
                <a
                  href={hero.primaryButtonHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#0D7A5F] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#095C47]"
                >
                  {hero.primaryButtonLabel} →
                </a>
              ) : (
                <Link
                  href={hero.primaryButtonHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0D7A5F] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#095C47]"
                >
                  {hero.primaryButtonLabel}
                  <span aria-hidden="true">→</span>
                </Link>
              )}

              <Link
                href="/mock-tests"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#0B1F3A] transition-colors hover:border-[#0B1F3A] hover:bg-slate-50"
              >
                Mock Tests
              </Link>
            </div>

            {(hero.showYoutubeLink || hero.showInstagramLink || hero.showWhatsappLink) ? (
              <div className="mt-7 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#243B53]">
                <span>Follow Us:</span>
                {hero.showYoutubeLink ? (
                  <a
                    href={settings.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#DC2626] text-white transition-opacity hover:opacity-90"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
                    </svg>
                  </a>
                ) : null}
                {hero.showInstagramLink ? (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#E1306C] text-white transition-opacity hover:opacity-90"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="2" y="2" width="20" height="20" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                    </svg>
                  </a>
                ) : null}
                {hero.showWhatsappLink ? (
                  <a
                    href={settings.whatsapp_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp Community"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#16A34A] text-white transition-opacity hover:opacity-90"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.5-.1-1.1-.3-1.9-.7-3.3-1.4-5.5-4.8-5.7-5-.2-.3-1.4-1.8-1.4-3.5s.9-2.5 1.2-2.8c.3-.3.7-.4.9-.4h.7c.2 0 .5-.1.8.6.3.7 1 2.4 1.1 2.6.1.2.1.4 0 .6-.1.2-.2.4-.4.6-.2.2-.3.4-.5.6-.2.2-.3.4-.1.7.2.3.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.9 1.8.3.2.5.1.7-.1.2-.2.8-1 1.1-1.3.2-.3.5-.3.8-.2.3.1 2.1 1 2.4 1.2.4.2.6.3.7.4.1.2.1.9-.1 1.5Z" />
                    </svg>
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Right Side: Glassy Transparent PNG Teacher Card (No Circle) */}
          <div className="relative lg:col-span-5">
            <div className="relative mx-auto max-w-[430px] overflow-hidden rounded-2xl border border-white/80 bg-white/45 p-4 pb-0 shadow-[0_14px_40px_rgba(11,31,58,0.08)] backdrop-blur-md">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#D1FAE5]/45 via-white/20 to-transparent"
              />
              {hero.teacherPhotoUrl ? (
                <div className="relative aspect-square w-full">
                  <Image
                    src={hero.teacherPhotoUrl}
                    alt={hero.teacherCaption || 'Laxman Sir — MED MINDSET WITH LX'}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 430px"
                    className="object-contain object-bottom drop-shadow-[0_10px_24px_rgba(11,31,58,0.14)]"
                  />
                </div>
              ) : (
                <div className="relative flex aspect-square w-full flex-col items-center justify-center p-8 text-center">
                  <Image
                    src={settings.logo_url || '/logo.png'}
                    alt={settings.site_name}
                    width={220}
                    height={55}
                    priority
                    className="h-11 w-auto object-contain"
                  />
                  <p className="mt-4 text-lg font-bold text-[#0B1F3A]">Laxman Sir</p>
                  <p className="text-xs font-semibold text-[#095C47]">Founder &amp; Nursing Educator</p>
                </div>
              )}

              {/* Credential Badges */}
              <div className="relative z-10 -mx-4 mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/70 bg-white/75 px-4 py-3 backdrop-blur-md">
                <div>
                  <p className="text-sm font-bold text-[#0B1F3A]">Laxman Sir</p>
                  <p className="text-[11px] font-medium text-[#095C47]">
                    Founder &amp; Nursing Educator
                  </p>
                </div>
                <Link
                  href="/about"
                  className="rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-right text-white transition-colors hover:bg-[#243B53]"
                >
                  <p className="text-[11px] font-bold tracking-wide text-[#FDE68A]">
                    AIR 3 • RML Lucknow
                  </p>
                  <p className="text-[10px] font-semibold text-slate-100">
                    8 Govt. Exams Cleared
                  </p>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: LATEST YOUTUBE VIDEOS */}
      <section className="border-b border-slate-200 bg-white py-14 md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <div className="flex items-center justify-center gap-4">
              <span className="hidden h-px w-16 bg-slate-300 sm:block" />
              <h2 className="text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
                Learn From Our Latest Classes
              </h2>
              <span className="hidden h-px w-16 bg-slate-300 sm:block" />
            </div>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-[#486581] sm:text-base">
              Watch our latest nursing lectures, examination analysis and educational sessions.
            </p>
          </div>

          {featuredVideos.length > 0 ? (
            <div className="mt-8">
              <p className="mb-3 text-xs font-bold tracking-wider text-[#095C47] uppercase">
                Featured Classes
              </p>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featuredVideos.map((video) => (
                  <VideoCard
                    key={`featured-${video.id}`}
                    video={video}
                    category={video.category_id ? categoryMap.get(video.category_id) : null}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {latestVideos.length > 0 ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
              {latestVideos.map((video) => (
                <VideoCard
                  key={video.id}
                  video={video}
                  category={video.category_id ? categoryMap.get(video.category_id) : null}
                  compact
                />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-xl border border-slate-200 bg-[#F8FAFC] p-8 text-center">
              <h3 className="text-base font-semibold text-[#0B1F3A]">
                Automatic YouTube Synchronization Ready
              </h3>
              <p className="mx-auto mt-2 max-w-xl text-sm text-[#486581]">
                The latest 6 classes uploaded to {settings.youtube_channel_handle} appear here
                automatically once synced with Supabase.
              </p>
              <a
                href={settings.youtube_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center rounded-md bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                Watch on YouTube
              </a>
            </div>
          )}

          <div className="mt-8 text-center">
            <Link
              href="/videos"
              className="inline-flex items-center gap-2 rounded-full bg-[#0B1F3A] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#243B53]"
            >
              See All Videos →
            </Link>
          </div>

          {/* Sub-section: Community Awareness Videos */}
          {communityAwarenessVideos.length > 0 ? (
            <div className="mt-12 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 sm:p-7">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <span className="inline-flex items-center rounded-full bg-[#0D7A5F] px-3 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                    Health &amp; Public Awareness
                  </span>
                  <h3 className="mt-2 text-xl font-bold text-[#0B1F3A] sm:text-2xl">
                    Community Awareness Videos
                  </h3>
                  <p className="mt-1 text-xs text-[#486581] sm:text-sm">
                    Essential public health guidance, first-aid awareness, and student support sessions.
                  </p>
                </div>
                <Link
                  href="/videos#community-awareness"
                  className="text-xs font-semibold text-[#0D7A5F] hover:underline"
                >
                  View in Video Library →
                </Link>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {communityAwarenessVideos.map((video) => (
                  <VideoCard
                    key={`ca-${video.id}`}
                    video={video}
                    category={video.category_id ? categoryMap.get(video.category_id) : null}
                    compact
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* SECTION 3: TEST SERIES */}
      <section className="bg-white py-6 md:py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="rounded-2xl border border-[#D1FAE5] bg-[#EDF7F4] px-5 py-10 sm:px-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
                Prepare. Practice. Perform.
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-sm text-[#243B53] sm:text-base">
                Explore nursing examination preparation resources and upcoming test series.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
              {testSeries.slice(0, 6).map((series) => {
                const hasExternal = Boolean(series.external_url);
                return (
                  <article
                    key={series.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-center shadow-2xs"
                  >
                    <div>
                      <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EDF7F4] text-[#0D7A5F]">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <h3 className="mt-3 text-sm font-bold text-[#0B1F3A]">{series.category}</h3>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#486581]">
                        {series.title}
                      </p>
                      <p className="mt-2 text-[10px] font-semibold text-[#095C47] uppercase">
                        {series.tests_count_label || series.access_info}
                      </p>
                    </div>

                    <div className="mt-4">
                      {hasExternal ? (
                        <a
                          href={series.external_url!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full items-center justify-center rounded-full bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#243B53]"
                        >
                          View Details →
                        </a>
                      ) : (
                        <Link
                          href={`/mock-tests#${series.slug}`}
                          className="inline-flex w-full items-center justify-center rounded-full bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#243B53]"
                        >
                          View Details →
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: WHY LEARN WITH MED MINDSET WITH LX */}
      <section className="border-b border-slate-200 bg-white py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <div className="flex items-center justify-center gap-4">
              <span className="hidden h-px w-16 bg-slate-300 sm:block" />
              <h2 className="text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
                {whyChooseUs.eyebrow}
              </h2>
              <span className="hidden h-px w-16 bg-slate-300 sm:block" />
            </div>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-[#486581]">
              {whyChooseUs.description}
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            {whyChooseUs.points.map((point, idx) => (
              <div
                key={point.title}
                className="flex flex-col items-center rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 text-center"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#EDF7F4] text-[#0D7A5F]">
                  <WhyPointIcon index={idx} />
                </span>
                <h3 className="mt-3 text-xs font-bold leading-snug text-[#0B1F3A] sm:text-sm">
                  {point.title}
                </h3>
                <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-[#486581]">
                  {point.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5 & 6: COMMUNITY + LATEST UPDATES SIDE-BY-SIDE */}
      <section className="bg-white py-12 md:py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-12">
          {/* Stay Connected. Keep Learning. */}
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 lg:col-span-6">
            <h2 className="text-xl font-bold text-[#0B1F3A] sm:text-2xl">
              {community.heading}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#486581] sm:text-sm">
              {community.description}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <a
                href={settings.youtube_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-[#DC2626]"
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[#DC2626] text-white">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                  <span className="text-sm font-bold text-[#0B1F3A]">YouTube</span>
                </div>
                <p className="mt-2.5 text-[11px] leading-relaxed text-[#486581]">
                  {community.youtubeDescription}
                </p>
              </a>

              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-[#E1306C]"
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[#E1306C] text-white">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="2" y="2" width="20" height="20" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                    </svg>
                  </span>
                  <span className="text-sm font-bold text-[#0B1F3A]">Instagram</span>
                </div>
                <p className="mt-2.5 text-[11px] leading-relaxed text-[#486581]">
                  {community.instagramDescription}
                </p>
              </a>

              <a
                href={settings.whatsapp_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col justify-between rounded-xl border border-[#BFE3D8] bg-[#EDF7F4] p-4 transition-colors hover:border-[#0D7A5F]"
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[#16A34A] text-white">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Z" />
                    </svg>
                  </span>
                  <span className="text-sm font-bold text-[#0B1F3A]">WhatsApp</span>
                </div>
                <p className="mt-2.5 text-[11px] leading-relaxed text-[#243B53]">
                  {community.whatsappDescription}
                </p>
              </a>
            </div>
          </div>

          {/* Latest Updates Preview */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-[#0B1F3A] sm:text-2xl">
                  Latest Updates
                </h2>
                <Link
                  href="/updates"
                  className="rounded-full bg-[#0B1F3A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#243B53]"
                >
                  View All Updates →
                </Link>
              </div>

              <div className="mt-5 grid gap-3.5 sm:grid-cols-3">
                {announcements.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                  >
                    <div>
                      <span className="inline-block rounded bg-[#0D7A5F] px-2 py-0.5 text-[10px] font-semibold text-white">
                        {item.category_tag}
                      </span>
                      <h3 className="mt-2.5 line-clamp-2 text-xs font-bold leading-snug text-[#0B1F3A]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-[11px] text-[#486581]">
                        {item.summary || item.body}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2.5 text-[11px]">
                      <time
                        dateTime={item.published_at || item.created_at}
                        className="text-[#627D98]"
                      >
                        {formatPublishedDate(item.published_at || item.created_at)}
                      </time>
                      <Link
                        href={`/updates#${item.slug}`}
                        className="font-semibold text-[#0D7A5F] hover:underline"
                      >
                        Read More
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
