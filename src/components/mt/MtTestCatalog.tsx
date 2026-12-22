'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

export interface MtCatalogItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  description?: string;
  duration_min: number;
  question_count: number;
  max_marks: number;
  price_paise: number;
  status?: string;
  owned: boolean;
  purchase_type?: 'Single' | 'Bundle';
  purchase_date?: string;
  attempted?: boolean;
  schedule_label?: string;
  language_label?: string;
  isBundle?: boolean;
  bundleTests?: Array<{ id: string; title: string; price_paise: number }>;
  created_at?: string;
}

interface MtTestCatalogProps {
  items: MtCatalogItem[];
  heading?: string;
  highlightWord?: string;
  subtitle?: string;
  showAttemptedTab?: boolean;
  showPurchasedFilter?: boolean;
  buyingTestId?: string | null;
  onBuyTest?: (item: MtCatalogItem) => void;
  emptyMessage?: string;
}

function formatShortDate(iso?: string): string {
  if (!iso) return 'Always Available';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Always Available';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function MtTestCatalog({
  items,
  heading = 'All Mock Tests &',
  highlightWord = 'Live',
  subtitle = 'Attempt timed CBT mock tests, check all-India rankings, and review detailed solutions.',
  showAttemptedTab = false,
  showPurchasedFilter = false,
  buyingTestId = null,
  onBuyTest,
  emptyMessage = 'No mock tests match your current filter.',
}: MtTestCatalogProps) {
  const [search, setSearch] = useState('');
  const [topTab, setTopTab] = useState<'all' | 'attempted'>('all');
  const [pillFilter, setPillFilter] = useState<string>('all');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [selectedBundle, setSelectedBundle] = useState<MtCatalogItem | null>(null);

  const hasNorcetPyq = useMemo(
    () => items.some((i) => i.category === 'NORCET PYQ' || i.isBundle),
    [items]
  );

  const bundleOffers = useMemo(
    () =>
      items
        .filter((i) => i.isBundle)
        .sort(
          (a, b) =>
            new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        ),
    [items]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.isBundle) continue;
      const cat = item.category?.trim();
      if (cat && cat !== 'NORCET PYQ') set.add(cat);
    }
    return Array.from(set);
  }, [items]);

  const allTestsCount = useMemo(
    () => items.filter((i) => !i.isBundle && i.category !== 'NORCET PYQ').length,
    [items]
  );

  const norcetPyqCount = useMemo(
    () => items.filter((i) => i.category === 'NORCET PYQ' && !i.isBundle).length,
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (item.isBundle) return false;
      if (topTab === 'attempted' && !item.attempted) return false;
      if (pillFilter === 'all' && item.category === 'NORCET PYQ') return false;
      if (pillFilter === 'purchased' && !item.owned) return false;
      if (pillFilter === 'free' && item.price_paise !== 0) return false;
      if (pillFilter === 'live' && (item.status === 'closed' || item.category === 'NORCET PYQ')) return false;
      if (pillFilter === 'NORCET PYQ' && item.category !== 'NORCET PYQ') return false;
      if (
        pillFilter !== 'all' &&
        pillFilter !== 'purchased' &&
        pillFilter !== 'free' &&
        pillFilter !== 'live' &&
        pillFilter !== 'NORCET PYQ' &&
        item.category !== pillFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
    return list.sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
  }, [items, search, topTab, pillFilter]);

  async function handleShare(item: MtCatalogItem) {
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/mock-tests/exam/${item.slug}`
        : `/mock-tests/exam/${item.slug}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: item.title,
          text: `Attempt ${item.title} on MED MINDSET WITH LX`,
          url,
        });
        return;
      }
    } catch {
      // Fallback to clipboard copy
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopiedSlug(item.slug);
        setTimeout(() => setCopiedSlug((prev) => (prev === item.slug ? null : prev)), 2000);
      }
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Search & Tabs Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search mock tests..."
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] py-2 pr-9 pl-3.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#00B5E2] focus:bg-white focus:outline-none"
            />
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </div>

          <div className="flex items-center gap-5 border-t border-slate-100 pt-2.5 text-sm font-semibold sm:border-t-0 sm:pt-0">
            <button
              type="button"
              onClick={() => setTopTab('all')}
              className={`relative flex items-center gap-2 pb-1 transition-colors ${
                topTab === 'all' ? 'text-[#0099C2]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>All Tests</span>
              <span className="rounded bg-[#E11D48] px-1.5 py-0.5 text-[10px] font-bold text-white">
                Live
              </span>
              {topTab === 'all' ? (
                <span className="absolute right-0 -bottom-1 left-0 h-0.5 rounded-full bg-[#00B5E2]" />
              ) : null}
            </button>

            {showAttemptedTab ? (
              <button
                type="button"
                onClick={() => setTopTab('attempted')}
                className={`relative pb-1 transition-colors ${
                  topTab === 'attempted' ? 'text-[#0099C2]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>Attempted</span>
                {topTab === 'attempted' ? (
                  <span className="absolute right-0 -bottom-1 left-0 h-0.5 rounded-full bg-[#00B5E2]" />
                ) : null}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Heading + Filter Pills */}
      <div className="space-y-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
            {heading} <span className="text-[#16A34A]">{highlightWord}</span> Tests
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPillFilter('all')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              pillFilter === 'all'
                ? 'bg-[#00B5E2] text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            All Tests ({allTestsCount})
          </button>

          {hasNorcetPyq ? (
            <button
              type="button"
              onClick={() => setPillFilter('NORCET PYQ')}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                pillFilter === 'NORCET PYQ'
                  ? 'bg-[#00B5E2] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              NORCET ALL PYQ ({norcetPyqCount})
            </button>
          ) : null}

          {showPurchasedFilter ? (
            <button
              type="button"
              onClick={() => setPillFilter('purchased')}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                pillFilter === 'purchased'
                  ? 'bg-[#00B5E2] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Purchased ({items.filter((i) => i.owned && !i.isBundle).length})
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setPillFilter('live')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              pillFilter === 'live'
                ? 'bg-[#00B5E2] text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Live Tests
          </button>

          {items.some((i) => i.price_paise === 0) ? (
            <button
              type="button"
              onClick={() => setPillFilter('free')}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                pillFilter === 'free'
                  ? 'bg-[#00B5E2] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Free
            </button>
          ) : null}

          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setPillFilter(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                pillFilter === cat
                  ? 'bg-[#00B5E2] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}

          {bundleOffers.map((offer) => (
            <button
              key={offer.id}
              type="button"
              onClick={() => setSelectedBundle(offer)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                offer.owned
                  ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'bg-[#0D7A5F] text-white shadow-xs hover:bg-[#095C47]'
              }`}
            >
              {offer.owned
                ? `✓ ${offer.title} (Unlocked)`
                : `🎁 ${offer.title} · ₹${Math.round(offer.price_paise / 100)}`}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Card Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          {emptyMessage}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isClosed = item.status === 'closed';
            const isFree = item.price_paise === 0;
            const canStart = item.owned || isFree;
            const priceRupees = (item.price_paise / 100).toFixed(0);

            return (
              <article
                key={`${item.owned ? 'owned' : 'avail'}-${item.id}`}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition hover:border-slate-300 hover:shadow-md"
              >
                <div className="p-4 pb-3.5">
                  {/* Top Badges Row */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isClosed ? (
                      <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-700 uppercase">
                        CLOSED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded bg-[#E11D48] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white uppercase">
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        LIVE TEST
                      </span>
                    )}

                    {isFree ? (
                      <span className="rounded bg-[#22C55E] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white uppercase">
                        FREE
                      </span>
                    ) : item.owned ? (
                      <span className="rounded bg-[#16A34A] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white uppercase">
                        {item.purchase_type ? `${item.purchase_type} · OWNED` : 'UNLOCKED'}
                      </span>
                    ) : (
                      <span className="rounded bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white">
                        ₹{priceRupees}
                      </span>
                    )}
                  </div>

                  {/* Test Title */}
                  {item.isBundle ? (
                    <button
                      type="button"
                      onClick={() => setSelectedBundle(item)}
                      className="mt-3 line-clamp-2 min-h-[2.75rem] text-left text-[15px] leading-snug font-bold text-[#0F172A] hover:text-[#0099C2]"
                    >
                      {item.title}
                    </button>
                  ) : (
                    <h3 className="mt-3 line-clamp-2 min-h-[2.75rem] text-[15px] leading-snug font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                  )}

                  {/* Compact Stats Row */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        className="h-3.5 w-3.5 text-slate-400"
                      >
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <path d="M14 2v6h6" />
                      </svg>
                      {item.isBundle
                        ? `${item.bundleTests?.length ?? item.question_count} Papers Included`
                        : `${item.question_count} Questions`}
                    </span>
                    {!item.isBundle ? (
                      <>
                        <span className="text-slate-300">|</span>
                        <span>{item.duration_min} Mins.</span>
                        <span className="text-slate-300">|</span>
                        <span>{item.max_marks} Marks</span>
                      </>
                    ) : null}
                  </div>

                  {/* Schedule / Action Row */}
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      <span className="truncate">
                        {item.owned && item.purchase_date
                          ? `Unlocked ${formatShortDate(item.purchase_date)}`
                          : item.isBundle
                            ? 'Click to view all papers'
                            : item.schedule_label || item.category || 'Always Available'}
                      </span>
                    </span>

                    {item.isBundle ? (
                      item.owned ? (
                        <button
                          type="button"
                          onClick={() => setPillFilter('NORCET PYQ')}
                          className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#00B5E2] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#0099C2]"
                        >
                          Open Papers →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedBundle(item)}
                          className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#22C55E] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#16A34A]"
                        >
                          View &amp; Buy ₹{priceRupees}
                        </button>
                      )
                    ) : canStart || !onBuyTest ? (
                      <Link
                        href={`/mock-tests/exam/${item.slug}`}
                        className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#00B5E2] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#0099C2]"
                      >
                        {canStart ? 'Start Now' : `Unlock ₹${priceRupees}`}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={buyingTestId === item.id}
                        onClick={() => onBuyTest(item)}
                        className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#22C55E] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#16A34A] disabled:opacity-60"
                      >
                        {buyingTestId === item.id ? 'Opening...' : `Buy ₹${priceRupees}`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Bottom Footer Strip */}
                <div className="flex items-center justify-between border-t border-slate-100 bg-[#F8FAFC] px-4 py-2 text-[11px] font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-sky-100 text-[9px] font-bold text-sky-700">
                      A
                    </span>
                    <span className="truncate">
                      {item.language_label || `English · ${item.category}`}
                    </span>
                  </span>

                  <div className="flex items-center gap-3">
                    <Link
                      href={`/mock-tests/exam/${item.slug}/leaderboard`}
                      className="font-semibold text-slate-600 hover:text-[#0099C2]"
                    >
                      Ranks
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleShare(item)}
                      className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#0099C2]"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        className="h-3.5 w-3.5"
                      >
                        <circle cx="18" cy="5" r="3" />
                        <circle cx="6" cy="12" r="3" />
                        <circle cx="18" cy="19" r="3" />
                        <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
                      </svg>
                      {copiedSlug === item.slug ? 'Copied!' : 'Share'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedBundle ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div>
                <span className="rounded-full bg-[#EDF7F4] px-2.5 py-0.5 text-[10px] font-bold text-[#095C47] uppercase">
                  Bundle Offer · {selectedBundle.bundleTests?.length ?? 0} Papers
                </span>
                <h3 className="mt-1.5 text-lg font-extrabold text-[#0B1F3A]">
                  {selectedBundle.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBundle(null)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
              >
                Close ✕
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
              {selectedBundle.description ? (
                <p className="text-xs leading-relaxed text-[#486581]">
                  {selectedBundle.description}
                </p>
              ) : null}

              <div>
                <p className="text-xs font-bold text-[#0B1F3A] uppercase">
                  Included Mock Tests ({selectedBundle.bundleTests?.length ?? 0})
                </p>
                <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50">
                  {(selectedBundle.bundleTests ?? []).map((bt, idx) => (
                    <li
                      key={bt.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#0B1F3A]">
                        {idx + 1}. {bt.title}
                      </span>
                      <span className="shrink-0 text-[11px] font-semibold text-[#0D7A5F]">
                        Included
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold text-[#627D98] uppercase">
                  One-Time Bundle Price
                </p>
                <p className="text-2xl font-extrabold text-[#0B1F3A]">
                  ₹{Math.round(selectedBundle.price_paise / 100)}
                </p>
              </div>
              {onBuyTest ? (
                <button
                  type="button"
                  disabled={buyingTestId === selectedBundle.id}
                  onClick={() => {
                    const target = selectedBundle;
                    setSelectedBundle(null);
                    onBuyTest(target);
                  }}
                  className="min-h-[44px] rounded-full bg-[#0D7A5F] px-6 text-xs font-bold text-white hover:bg-[#095C47] disabled:opacity-60"
                >
                  {buyingTestId === selectedBundle.id
                    ? 'Opening Cashfree...'
                    : `Pay ₹${Math.round(selectedBundle.price_paise / 100)} & Unlock All →`}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
