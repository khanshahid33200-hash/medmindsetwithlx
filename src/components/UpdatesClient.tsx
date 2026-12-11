'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { formatPublishedDate } from '@/components/VideoCard';
import { UPDATE_CATEGORIES, type Announcement } from '@/types/database';

interface UpdatesClientProps {
  announcements: Announcement[];
}

const PAGE_SIZE = 8;

export function UpdatesClient({ announcements }: UpdatesClientProps) {
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [query, setQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  const tags = useMemo(() => {
    const set = new Set<string>(UPDATE_CATEGORIES);
    for (const item of announcements) {
      if (item.category_tag) set.add(item.category_tag);
    }
    return Array.from(set);
  }, [announcements]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return announcements.filter((item) => {
      const matchesTag = selectedTag === 'all' || item.category_tag === selectedTag;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q);
      return matchesTag && matchesQuery;
    });
  }, [announcements, selectedTag, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search recruitment notifications, exam updates, admit cards..."
              aria-label="Search announcements"
              className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0D7A5F] focus:outline-none md:max-w-md"
            />
            <p className="text-xs font-semibold text-[#486581]">
              Showing {filtered.length} updates
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedTag('all');
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedTag === 'all'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'border border-slate-300 bg-white text-[#243B53] hover:bg-slate-100'
              }`}
            >
              All Updates
            </button>
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setSelectedTag(tag);
                  setPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedTag === tag
                    ? 'bg-[#0D7A5F] text-white'
                    : 'border border-slate-300 bg-white text-[#243B53] hover:bg-slate-100'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {paged.length > 0 ? (
        <div className="space-y-5">
          {paged.map((item) => (
            <article
              key={item.id}
              id={item.slug}
              className="scroll-mt-28 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition-colors hover:border-slate-300"
            >
              <div className="grid md:grid-cols-12">
                {item.image_url ? (
                  <div className="relative aspect-[16/10] w-full bg-slate-100 md:col-span-4 md:aspect-auto md:min-h-[210px]">
                    <Image
                      src={item.image_url}
                      alt={item.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 320px"
                      className="object-cover"
                    />
                  </div>
                ) : null}

                <div className={`p-6 sm:p-7 ${item.image_url ? 'md:col-span-8' : 'md:col-span-12'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#0D7A5F] px-3 py-0.5 text-[11px] font-semibold text-white">
                        {item.category_tag}
                      </span>
                      {item.is_pinned ? (
                        <span className="rounded-full bg-[#0B1F3A] px-3 py-0.5 text-[11px] font-semibold text-white">
                          Featured
                        </span>
                      ) : null}
                    </div>
                    <time
                      dateTime={item.published_at || item.created_at}
                      className="text-xs font-medium text-[#627D98]"
                    >
                      Published {formatPublishedDate(item.published_at || item.created_at)}
                    </time>
                  </div>

                  <h2 className="mt-3 text-xl font-bold text-[#0B1F3A]">{item.title}</h2>
                  {item.summary ? (
                    <p className="mt-2 text-sm font-medium text-[#243B53]">{item.summary}</p>
                  ) : null}
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#486581]">
                    {item.body}
                  </p>

                  {item.external_url ? (
                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <a
                        href={item.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1F3A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#243B53]"
                      >
                        View Official Reference Link ↗
                      </a>
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#D1FAE5] bg-[#EDF7F4] p-10 text-center">
          <h3 className="text-lg font-bold text-[#0B1F3A]">No Matching Updates Found</h3>
          <p className="mt-2 text-sm text-[#243B53]">
            Try clearing your search or selecting another notification category.
          </p>
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between border-t border-slate-200 pt-5 text-xs text-[#486581]">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-slate-300 bg-white px-4 py-1.5 font-semibold disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-full border border-slate-300 bg-white px-4 py-1.5 font-semibold disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
