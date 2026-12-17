import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { SectionHeading } from '@/components/SectionHeading';
import { SocialCardsGrid } from '@/components/SocialCardsGrid';
import { VideoCard, formatPublishedDate } from '@/components/VideoCard';
import { getHomePageData, getWebsiteSettings } from '@/lib/data';
import { getSiteUrl } from '@/lib/env';
import { maybeAutoSyncVideos } from '@/lib/youtube';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getWebsiteSettings();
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

  const spotlightVideo = featuredVideos[0] ?? latestVideos[0] ?? null;
  const gridVideos = latestVideos.filter((v) => v.id !== spotlightVideo?.id).slice(0, 6);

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

      {/* SECTION 1: CLASSY & GLASSY EDITORIAL HERO */}
      <section className="bg-glass-canvas relative overflow-hidden border-b border-white/80">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="lg:col-span-7">
            <span className="glass-panel inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-bold tracking-[0.18em] text-[#0B6E53] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B8923E]" />
              {hero.eyebrow}
            </span>

            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-[#061121] sm:text-5xl lg:leading-[1.09]">
              {headingMain}
              {headingHighlight ? (
                <>
                  {' '}
                  <span className="font-editorial italic font-semibold text-[#0B6E53]">
                    {headingHighlight}
                  </span>
                </>
              ) : null}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#486581] sm:text-lg">
              {hero.description}
            </p>

            {hero.teacherBrief ? (
              <div className="glass-panel mt-6 max-w-xl rounded-2xl border-l-[3px] border-l-[#B8923E] p-4 sm:p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.16em] text-[#0B6E53] uppercase">
                      Guided by Laxman Sir
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#243B53] sm:text-sm">
                      {hero.teacherBrief}
                    </p>
                  </div>
                  <Link
                    href="/about"
                    className="shrink-0 text-xs font-semibold text-[#061121] underline decoration-[#B8923E] underline-offset-4 hover:text-[#0B6E53]"
                  >
                    Read bio →
                  </Link>
                </div>
              </div>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              {isPrimaryExternal ? (
                <a
                  href={hero.primaryButtonHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#061121] px-7 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#0B6E53]"
                >
                  {hero.primaryButtonLabel} →
                </a>
              ) : (
                <Link
                  href={hero.primaryButtonHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[#061121] px-7 py-3 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#0B6E53]"
                >
                  {hero.primaryButtonLabel}
                  <span aria-hidden="true">→</span>
                </Link>
              )}

              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full bg-[#0B6E53] px-7 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-[#08543f]"
              >
                Mock Test →
              </Link>

              <Link
                href="/mock-tests"
                className="glass-panel inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-[#061121] transition-all hover:border-[#061121]"
              >
                Explore Mock Tests
              </Link>
            </div>

            {(hero.showYoutubeLink || hero.showInstagramLink || hero.showWhatsappLink) ? (
              <div className="mt-7 flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#486581]">
                <span className="mr-1 tracking-wider uppercase">Connect:</span>
                {hero.showYoutubeLink ? (
                  <a
                    href={settings.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-panel rounded-full px-3.5 py-1.5 text-[#061121] transition-colors hover:border-[#DC2626] hover:text-[#DC2626]"
                  >
                    YouTube ↗
                  </a>
                ) : null}
                {hero.showInstagramLink ? (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-panel rounded-full px-3.5 py-1.5 text-[#061121] transition-colors hover:border-[#E1306C] hover:text-[#E1306C]"
                  >
                    Instagram ↗
                  </a>
                ) : null}
                {hero.showWhatsappLink ? (
                  <a
                    href={settings.whatsapp_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-[#BFE3D8] bg-[#EDF7F3]/90 px-3.5 py-1.5 text-[#0B6E53] backdrop-blur-md transition-colors hover:bg-[#0B6E53] hover:text-white"
                  >
                    WhatsApp Community ↗
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Right Side: Layered Frosted Glass Portrait Pedestal (No Circle) */}
          <div className="relative lg:col-span-5">
            <div className="glass-panel relative mx-auto max-w-[440px] overflow-hidden rounded-3xl p-5 pb-0">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#0B6E53]/10 via-white/30 to-[#B8923E]/12"
              />
              {hero.teacherPhotoUrl ? (
                <div className="relative aspect-[4/4.1] w-full">
                  <Image
                    src={hero.teacherPhotoUrl}
                    alt={hero.teacherCaption || 'Laxman Sir — MED MINDSET WITH LX'}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 440px"
                    className="object-contain object-bottom drop-shadow-[0_18px_36px_rgba(6,17,33,0.18)]"
                  />
                </div>
              ) : (
                <div className="relative flex aspect-[4/4.1] w-full flex-col items-center justify-center p-8 text-center">
                  <Image
                    src={settings.logo_url || '/logo.png'}
                    alt={settings.site_name}
                    width={220}
                    height={55}
                    priority
                    className="h-11 w-auto object-contain"
                  />
                  <p className="mt-4 text-lg font-bold text-[#061121]">Laxman Sir</p>
                  <p className="text-xs font-semibold text-[#0B6E53]">
                    Founder &amp; Nursing Educator
                  </p>
                </div>
              )}

              <div className="relative z-10 -mx-5 mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-white/80 bg-white/75 px-5 py-3.5 backdrop-blur-xl">
                <div>
                  <p className="text-sm font-bold text-[#061121]">Laxman Sir</p>
                  <p className="text-[11px] font-medium text-[#0B6E53]">
                    Founder &amp; Nursing Educator
                  </p>
                </div>
                <Link
                  href="/about"
                  className="rounded-xl bg-[#061121] px-3.5 py-2 text-right text-white shadow-sm transition-colors hover:bg-[#0B6E53]"
                >
                  <p className="text-[11px] font-bold tracking-wide text-[#E7D4A5]">
                    AIR 3 • RML Lucknow
                  </p>
                  <p className="text-[10px] font-medium text-slate-200">
                    8 Govt. Exams Cleared
                  </p>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: ASYMMETRIC LECTURE ARCHIVE & COMMUNITY AWARENESS */}
      <section className="bg-white py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="01 / Lecture Archive"
              title="Learn From Our Latest Classes"
              subtitle="Watch our latest nursing lectures, examination analysis and educational sessions."
            />
            <Link
              href="/videos"
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#061121] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B6E53]"
            >
              See All Videos →
            </Link>
          </div>

          {spotlightVideo ? (
            <div className="mt-10 space-y-8">
              {/* Spotlight Featured Glass Card (breaks uniform grid monotony) */}
              <article className="glass-panel group grid overflow-hidden rounded-3xl lg:grid-cols-12">
                <a
                  href={spotlightVideo.watch_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative aspect-video w-full overflow-hidden bg-slate-900/10 lg:col-span-7 lg:aspect-auto lg:min-h-[300px]"
                >
                  <Image
                    src={spotlightVideo.thumbnail_url}
                    alt={spotlightVideo.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 660px"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-[#061121]/20">
                    <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/75 bg-white/85 text-[#061121] shadow-xl backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </span>
                  </span>
                </a>

                <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#061121] px-3 py-1 text-[10px] font-bold tracking-wider text-[#E7D4A5] uppercase">
                        Latest Spotlight
                      </span>
                      <time
                        dateTime={spotlightVideo.published_at}
                        className="text-xs font-medium text-[#627D98]"
                      >
                        {formatPublishedDate(spotlightVideo.published_at)}
                      </time>
                    </div>

                    <h3 className="mt-4 font-editorial text-xl font-bold leading-snug text-[#061121] sm:text-2xl">
                      <a
                        href={spotlightVideo.watch_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#0B6E53]"
                      >
                        {spotlightVideo.title}
                      </a>
                    </h3>

                    {spotlightVideo.description ? (
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#486581]">
                        {spotlightVideo.description}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200/70 pt-5">
                    <a
                      href={spotlightVideo.watch_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-[#DC2626] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#B91C1C]"
                    >
                      ▶ Watch on YouTube
                    </a>
                    <Link
                      href="/videos"
                      className="text-xs font-semibold text-[#061121] hover:text-[#0B6E53]"
                    >
                      Browse full archive →
                    </Link>
                  </div>
                </div>
              </article>

              {gridVideos.length > 0 ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {gridVideos.map((video) => (
                    <VideoCard
                      key={video.id}
                      video={video}
                      category={video.category_id ? categoryMap.get(video.category_id) : null}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="glass-panel mt-10 rounded-3xl p-8 text-center">
              <h3 className="text-base font-bold text-[#061121]">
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
                className="mt-4 inline-flex items-center rounded-full bg-[#DC2626] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                Watch on YouTube
              </a>
            </div>
          )}

          {/* Sub-section: Community Awareness Videos (Smoky Midnight Glass Panel) */}
          {communityAwarenessVideos.length > 0 ? (
            <div className="bg-glass-dark-canvas mt-14 rounded-3xl p-6 text-white shadow-[0_24px_60px_-20px_rgba(6,17,33,0.45)] sm:p-10">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold tracking-[0.18em] text-[#E7D4A5] uppercase backdrop-blur-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                    Health &amp; Public Awareness
                  </span>
                  <h3 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                    Community Awareness Videos
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-300 sm:text-sm">
                    Essential public health guidance, first-aid awareness, and student support sessions.
                  </p>
                </div>
                <Link
                  href="/videos#community-awareness"
                  className="shrink-0 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#061121]"
                >
                  View in Library →
                </Link>
              </div>

              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {communityAwarenessVideos.map((video) => (
                  <VideoCard
                    key={`ca-${video.id}`}
                    video={video}
                    category={video.category_id ? categoryMap.get(video.category_id) : null}
                    compact
                    dark
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* SECTION 3: FROSTED GLASS TEST SERIES SHOWCASE */}
      <section className="bg-glass-canvas border-y border-white/80 py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="02 / Examination Readiness"
            title="Prepare. Practice. Perform."
            subtitle="Explore nursing examination preparation resources and upcoming test series."
            centered
          />

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {testSeries.slice(0, 6).map((series) => {
              const hasExternal = Boolean(series.external_url);
              return (
                <article
                  key={series.id}
                  className="glass-panel flex flex-col justify-between rounded-2xl p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#0B6E53]/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#EDF7F3] px-3 py-1 text-[11px] font-semibold text-[#0B6E53]">
                        {series.category}
                      </span>
                      <span className="rounded-full border border-slate-200/80 bg-white/80 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-[#061121] uppercase">
                        {series.tests_count_label || series.access_info}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-[#061121]">{series.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#486581] sm:text-sm">
                      {series.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-slate-200/70 pt-4">
                    {hasExternal ? (
                      <a
                        href={series.external_url!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center rounded-full bg-[#061121] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B6E53]"
                      >
                        View Details ↗
                      </a>
                    ) : (
                      <Link
                        href={`/mock-tests#${series.slug}`}
                        className="inline-flex w-full items-center justify-center rounded-full bg-[#061121] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B6E53]"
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
      </section>

      {/* SECTION 4: EDITORIAL SPLIT — WHY LEARN WITH MED MINDSET WITH LX */}
      <section className="bg-white py-16 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:sticky lg:top-28 lg:col-span-5">
            <p className="text-[11px] font-bold tracking-[0.2em] text-[#0B6E53] uppercase">
              03 / Academic Pillars
            </p>
            <h2 className="mt-2 font-editorial text-3xl font-bold leading-tight text-[#061121] sm:text-4xl">
              {whyChooseUs.eyebrow}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#486581] sm:text-base">
              {whyChooseUs.description}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/pdfs"
                className="rounded-full bg-[#061121] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#0B6E53]"
              >
                Explore Study PDFs →
              </Link>
              <Link
                href="/about"
                className="rounded-full border border-slate-300 px-5 py-2.5 text-xs font-semibold text-[#061121] hover:border-[#061121]"
              >
                About Laxman Sir
              </Link>
            </div>
          </div>

          <div className="divide-y divide-slate-200/80 rounded-3xl border border-slate-200/80 bg-[#FAF9F6] px-6 py-2 lg:col-span-7">
            {whyChooseUs.points.map((point, idx) => (
              <div key={point.title} className="flex items-start gap-5 py-5">
                <span className="font-editorial mt-0.5 text-2xl font-semibold text-[#B8923E]">
                  0{idx + 1}
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#061121]">{point.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#486581]">
                    {point.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5 & 6: GLASS COMMUNITY & UPDATES BENTO */}
      <section className="bg-glass-canvas border-t border-white/80 py-16 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12">
          <div className="glass-panel rounded-3xl p-7 lg:col-span-6">
            <p className="text-[11px] font-bold tracking-[0.18em] text-[#0B6E53] uppercase">
              04 / Community
            </p>
            <h2 className="mt-1.5 text-2xl font-bold text-[#061121]">{community.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#486581]">
              {community.description}
            </p>
            <div className="mt-6">
              <SocialCardsGrid
                youtubeUrl={settings.youtube_url}
                instagramUrl={settings.instagram_url}
                whatsappUrl={settings.whatsapp_url}
                youtubeText={community.youtubeDescription}
                instagramText={community.instagramDescription}
                whatsappText={community.whatsappDescription}
              />
            </div>
          </div>

          <div className="glass-panel flex flex-col justify-between rounded-3xl p-7 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.18em] text-[#0B6E53] uppercase">
                    05 / Bulletin
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-[#061121]">Latest Updates</h2>
                </div>
                <Link
                  href="/updates"
                  className="rounded-full bg-[#061121] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B6E53]"
                >
                  View All Updates →
                </Link>
              </div>

              <div className="mt-6 space-y-3.5">
                {announcements.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-white/90 bg-white/75 p-4 backdrop-blur-md transition-all hover:bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#0B6E53] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        {item.category_tag}
                      </span>
                      <time
                        dateTime={item.published_at || item.created_at}
                        className="text-xs font-medium text-[#627D98]"
                      >
                        {formatPublishedDate(item.published_at || item.created_at)}
                      </time>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-[#061121]">{item.title}</h3>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <p className="line-clamp-1 text-xs text-[#486581]">
                        {item.summary || item.body}
                      </p>
                      <Link
                        href={`/updates#${item.slug}`}
                        className="shrink-0 text-xs font-semibold text-[#0B6E53] hover:underline"
                      >
                        Read More →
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
