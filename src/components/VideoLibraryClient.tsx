'use client';

import { useMemo, useState } from 'react';
import { SectionHeading } from '@/components/SectionHeading';
import { VideoCard } from '@/components/VideoCard';
import { DEFAULT_COMMUNITY_AWARENESS_VIDEOS } from '@/lib/defaults';
import type { EducationalCategory, YouTubeVideo } from '@/types/database';

interface VideoLibraryClientProps {
  videos: YouTubeVideo[];
  categories: EducationalCategory[];
  initialCategorySlug?: string;
  youtubeUrl: string;
  youtubeHandle: string;
}

export function VideoLibraryClient({
  videos,
  categories,
  initialCategorySlug = 'all',
  youtubeUrl,
  youtubeHandle,
}: VideoLibraryClientProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string>(initialCategorySlug || 'all');

  const categoryById = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat])),
    [categories]
  );

  const selectedCategory = useMemo(
    () => categories.find((c) => c.slug === selectedSlug) ?? null,
    [categories, selectedSlug]
  );

  const featuredVideos = useMemo(
    () => videos.filter((v) => v.is_featured),
    [videos]
  );

  const communityAwarenessVideos = useMemo(() => {
    const fromDb = videos.filter((v) => v.is_community_awareness === true);
    return fromDb.length > 0 ? fromDb : DEFAULT_COMMUNITY_AWARENESS_VIDEOS;
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videos.filter((video) => {
      const matchesCategory =
        selectedSlug === 'all' ||
        (selectedCategory ? video.category_id === selectedCategory.id : true);
      const matchesQuery =
        !q ||
        video.title.toLowerCase().includes(q) ||
        video.description.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [videos, searchQuery, selectedSlug, selectedCategory]);

  return (
    <div className="space-y-12">
      {/* Featured Videos inside Mint Panel */}
      {featuredVideos.length > 0 && selectedSlug === 'all' && !searchQuery.trim() ? (
        <div className="rounded-2xl border border-[#D1FAE5] bg-[#EDF7F4] p-6 sm:p-8">
          <SectionHeading
            title="Featured Classes"
            subtitle="Recommended sessions selected by Laxman Sir"
            centered
          />
          <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredVideos.map((video) => (
              <VideoCard
                key={`featured-${video.id}`}
                video={video}
                category={video.category_id ? categoryById.get(video.category_id) : null}
              />
            ))}
          </div>
        </div>
      ) : null}

      {/* Search & Category Filters */}
      <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-sm">
            <label htmlFor="video-search" className="sr-only">
              Search videos by title
            </label>
            <input
              id="video-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search videos by title or topic..."
              className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0D7A5F] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            <button
              type="button"
              onClick={() => setSelectedSlug('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedSlug === 'all'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'border border-slate-300 bg-white text-[#243B53] hover:bg-slate-100'
              }`}
            >
              All ({videos.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedSlug(cat.slug)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedSlug === cat.slug
                    ? 'bg-[#0D7A5F] text-white'
                    : 'border border-slate-300 bg-white text-[#243B53] hover:bg-slate-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Video Grid */}
      {filteredVideos.length > 0 ? (
        <div>
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <SectionHeading
              title={selectedCategory ? `${selectedCategory.name} Classes` : 'All Uploaded Videos'}
            />
            <p className="text-xs font-semibold text-[#486581]">
              Showing {filteredVideos.length} {filteredVideos.length === 1 ? 'video' : 'videos'}
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVideos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                category={video.category_id ? categoryById.get(video.category_id) : null}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#D1FAE5] bg-[#EDF7F4] p-10 text-center">
          <h3 className="text-lg font-bold text-[#0B1F3A]">
            {videos.length === 0
              ? 'No Videos Synchronized Yet'
              : 'No Matching Videos Found'}
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#243B53]">
            {videos.length === 0
              ? `Uploads from ${youtubeHandle} will appear here automatically after synchronization in the Admin Panel or scheduled sync.`
              : 'Try clearing your search term or switching back to All categories.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {videos.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSlug('all');
                }}
                className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50"
              >
                Reset Filters
              </button>
            ) : null}
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#DC2626] px-5 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C]"
            >
              Watch on YouTube
            </a>
          </div>
        </div>
      )}

      {/* Community Awareness Videos Sub-section */}
      {communityAwarenessVideos.length > 0 ? (
        <div
          id="community-awareness"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8"
        >
          <SectionHeading
            title="Community Awareness Videos"
            subtitle="Public health awareness, first-aid precautions, and student guidance sessions."
            centered
          />
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {communityAwarenessVideos.map((video) => (
              <VideoCard
                key={`ca-lib-${video.id}`}
                video={video}
                category={video.category_id ? categoryById.get(video.category_id) : null}
                compact
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
