'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { formatPublishedDate } from '@/components/VideoCard';
import { PDF_CATEGORIES, type PdfResource } from '@/types/database';

interface PdfLibraryClientProps {
  resources: PdfResource[];
}

export function PdfLibraryClient({ resources }: PdfLibraryClientProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return resources.filter((item) => {
      const matchesCat =
        selectedCategory === 'all' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [resources, searchQuery, selectedCategory]);

  return (
    <div className="space-y-8">
      {/* Search & Category Pills */}
      <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search study materials, subjects, or exam notes..."
              aria-label="Search PDF resources"
              className="w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0D7A5F] focus:outline-none md:max-w-md"
            />
            <p className="text-xs font-semibold text-[#486581]">
              Showing {filtered.length} of {resources.length} resources
            </p>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="PDF categories">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'border border-slate-300 bg-white text-[#243B53] hover:bg-slate-100'
              }`}
            >
              All Categories
            </button>
            {PDF_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedCategory === category
                    ? 'bg-[#0D7A5F] text-white'
                    : 'border border-slate-300 bg-white text-[#243B53] hover:bg-slate-100'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Resource Cards */}
      {filtered.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition-colors hover:border-[#0D7A5F]"
            >
              <div>
                {item.cover_image_url ? (
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-slate-100 bg-slate-100">
                    <Image
                      src={item.cover_image_url}
                      alt={item.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                ) : null}

                <div className="p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#EDF7F4] px-2.5 py-1 text-[11px] font-semibold text-[#095C47]">
                      {item.category}
                    </span>
                    <time
                      dateTime={item.created_at}
                      className="text-xs font-medium text-[#627D98]"
                    >
                      {formatPublishedDate(item.created_at)}
                    </time>
                  </div>

                  <h2 className="mt-3 text-lg font-bold leading-snug text-[#0B1F3A]">
                    {item.title}
                  </h2>

                  {item.description ? (
                    <p className="mt-2 text-sm leading-relaxed text-[#486581]">
                      {item.description}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="border-t border-slate-100 bg-[#F8FAFC] px-6 py-4">
                <a
                  href={item.drive_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0D7A5F] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#095C47]"
                >
                  Open PDF →
                </a>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#D1FAE5] bg-[#EDF7F4] p-10 text-center">
          <h2 className="text-lg font-bold text-[#0B1F3A]">
            {resources.length === 0
              ? 'Study Material Library Ready'
              : 'No Matching PDF Resources'}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#243B53]">
            {resources.length === 0
              ? 'Study notes, previous year papers, and nursing protocols added by Laxman Sir via Google Drive links will appear here automatically.'
              : 'Try adjusting your search query or choosing a different category.'}
          </p>
          {resources.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="mt-5 rounded-full bg-[#0B1F3A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#243B53]"
            >
              Reset Filters
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
