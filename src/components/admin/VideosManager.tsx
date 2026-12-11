'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { SyncYouTubeButton } from '@/components/admin/SyncYouTubeButton';
import { formatPublishedDate } from '@/components/VideoCard';
import {
  addManualVideoAction,
  updateVideoAdminMetaAction,
} from '@/lib/admin-actions';
import type { EducationalCategory, WebsiteSettings, YouTubeVideo } from '@/types/database';

interface VideosManagerProps {
  initialVideos: YouTubeVideo[];
  categories: EducationalCategory[];
  settings: WebsiteSettings;
}

const PAGE_SIZE = 10;

export function VideosManager({
  initialVideos,
  categories,
  settings,
}: VideosManagerProps) {
  const router = useRouter();
  const [videos, setVideos] = useState<YouTubeVideo[]>(initialVideos);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Add video by URL form
  const [newUrl, setNewUrl] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newIsCommunity, setNewIsCommunity] = useState(true);
  const [adding, setAdding] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return videos;
    return videos.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.youtube_video_id.toLowerCase().includes(q)
    );
  }, [videos, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  async function handleAddVideo(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setFeedback(null);
    const res = await addManualVideoAction({
      urlOrId: newUrl,
      title: newTitle || undefined,
      category_id: newCategoryId || null,
      is_community_awareness: newIsCommunity,
    });
    setFeedback(res.message);
    setAdding(false);
    if (res.ok) {
      setNewUrl('');
      setNewTitle('');
      setNewCategoryId('');
      router.refresh();
    }
  }

  async function patchVideo(
    id: string,
    updates: {
      is_featured?: boolean;
      is_visible?: boolean;
      show_on_homepage?: boolean;
      is_community_awareness?: boolean;
      category_id?: string | null;
    }
  ) {
    setBusyId(id);
    setFeedback(null);
    const res = await updateVideoAdminMetaAction(id, updates);
    if (res.ok) {
      setVideos((prev) =>
        prev.map((v) => (v.id === id ? { ...v, ...updates } : v))
      );
      setFeedback(res.message);
    } else {
      setFeedback(res.message);
    }
    setBusyId(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">YouTube Video Management</h1>
          <p className="mt-1 text-sm text-[#486581]">
            Channel: {settings.youtube_channel_handle} • Last sync:{' '}
            {settings.last_youtube_sync_at
              ? formatPublishedDate(settings.last_youtube_sync_at)
              : 'Never'}
            {settings.youtube_sync_error ? ` (Error: ${settings.youtube_sync_error})` : ''}
          </p>
        </div>
        <SyncYouTubeButton />
      </div>

      {/* Add Video by YouTube URL */}
      <form
        onSubmit={handleAddVideo}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <h2 className="text-base font-bold text-[#0B1F3A]">
          Add Video by YouTube URL (Community Awareness or Library)
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Optional custom title (auto-fetched if blank)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={newCategoryId}
            onChange={(e) => setNewCategoryId(e.target.value)}
            aria-label="Category for new video"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Uncategorized</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#243B53]">
            <input
              type="checkbox"
              checked={newIsCommunity}
              onChange={(e) => setNewIsCommunity(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Show in &ldquo;Community Awareness Videos&rdquo; sub-section
          </label>
          <button
            type="submit"
            disabled={adding}
            className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#243B53] disabled:opacity-60"
          >
            {adding ? 'Adding Video...' : 'Add Video'}
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search synced videos by title or YouTube ID..."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm sm:max-w-sm"
        />
        {feedback ? <p className="text-xs font-medium text-[#095C47]">{feedback}</p> : null}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-[#486581] uppercase">
            <tr>
              <th className="px-4 py-3">Video</th>
              <th className="px-4 py-3">Published</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Community</th>
              <th className="px-4 py-3">Featured</th>
              <th className="px-4 py-3">Homepage</th>
              <th className="px-4 py-3">Library</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paged.length > 0 ? (
              paged.map((video) => (
                <tr key={video.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded bg-slate-100">
                        <Image
                          src={video.thumbnail_url}
                          alt={video.title}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <a
                          href={video.watch_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="line-clamp-1 font-semibold text-[#0B1F3A] hover:text-[#0D7A5F]"
                        >
                          {video.title}
                        </a>
                        <p className="text-xs text-[#627D98]">
                          ID: {video.youtube_video_id} • {video.sync_source.toUpperCase()}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#486581]">
                    {formatPublishedDate(video.published_at)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Category for ${video.title}`}
                      disabled={busyId === video.id}
                      value={video.category_id || ''}
                      onChange={(e) =>
                        patchVideo(video.id, { category_id: e.target.value || null })
                      }
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0B1F3A]"
                    >
                      <option value="">Uncategorized</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={busyId === video.id}
                      onClick={() =>
                        patchVideo(video.id, {
                          is_community_awareness: !video.is_community_awareness,
                        })
                      }
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                        video.is_community_awareness
                          ? 'bg-[#0D7A5F] text-white'
                          : 'border border-slate-300 bg-white text-[#243B53]'
                      }`}
                    >
                      {video.is_community_awareness ? 'Awareness' : 'Standard'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={busyId === video.id}
                      onClick={() => patchVideo(video.id, { is_featured: !video.is_featured })}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                        video.is_featured
                          ? 'bg-[#0B1F3A] text-white'
                          : 'border border-slate-300 bg-white text-[#243B53]'
                      }`}
                    >
                      {video.is_featured ? 'Featured' : 'Standard'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={busyId === video.id}
                      onClick={() =>
                        patchVideo(video.id, {
                          show_on_homepage: !(video.show_on_homepage ?? true),
                        })
                      }
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                        (video.show_on_homepage ?? true)
                          ? 'bg-[#EDF7F4] text-[#095C47]'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {(video.show_on_homepage ?? true) ? 'Shown' : 'Excluded'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={busyId === video.id}
                      onClick={() => patchVideo(video.id, { is_visible: !video.is_visible })}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                        video.is_visible
                          ? 'bg-[#EDF7F4] text-[#095C47]'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {video.is_visible ? 'Visible' : 'Hidden'}
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-[#486581]">
                  No synced videos found. Click &ldquo;Sync YouTube Now&rdquo; or add a YouTube
                  URL above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-[#486581]">
          <span>
            Page {currentPage} of {totalPages} ({filtered.length} videos)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
