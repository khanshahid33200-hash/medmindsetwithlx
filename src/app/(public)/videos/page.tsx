import type { Metadata } from 'next';
import { PageHero } from '@/components/PageHero';
import { VideoLibraryClient } from '@/components/VideoLibraryClient';
import { formatPublishedDate } from '@/components/VideoCard';
import { getEnabledCategories, getVisibleVideos, getWebsiteSettings } from '@/lib/data';
import { maybeAutoSyncVideos } from '@/lib/youtube';

export const revalidate = 1800;

export const metadata: Metadata = {
  title: 'Latest Videos',
  description:
    'Watch the latest nursing education classes and exam preparation videos from MED MINDSET WITH LX on YouTube.',
  alternates: { canonical: '/videos' },
};

interface VideosPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function VideosPage({ searchParams }: VideosPageProps) {
  const params = await searchParams;
  const [settings, categories] = await Promise.all([
    getWebsiteSettings(),
    getEnabledCategories(),
  ]);

  const didSync = await maybeAutoSyncVideos(settings.last_youtube_sync_at);
  const videos = await getVisibleVideos(didSync);

  return (
    <>
      <PageHero
        badge="Official YouTube Library"
        title="Learn From Our"
        highlight="Latest Classes"
        description={`Automatically synchronized from ${settings.youtube_channel_handle}. Search by topic or filter by government nursing exam stream.`}
        actions={[
          {
            label: 'Open YouTube Channel ↗',
            href: settings.youtube_url,
            variant: 'primary',
            external: true,
          },
          { label: 'Explore PDFs', href: '/pdfs', variant: 'secondary' },
        ]}
        aside={
          settings.last_youtube_sync_at ? (
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-[#486581]">
              <span className="block font-semibold text-[#0B1F3A]">YouTube Sync Active</span>
              <span>Last synced: {formatPublishedDate(settings.last_youtube_sync_at)}</span>
            </div>
          ) : undefined
        }
      />

      <section className="bg-white py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <VideoLibraryClient
            videos={videos}
            categories={categories}
            initialCategorySlug={params.category || 'all'}
            youtubeUrl={settings.youtube_url}
            youtubeHandle={settings.youtube_channel_handle}
          />
        </div>
      </section>
    </>
  );
}
