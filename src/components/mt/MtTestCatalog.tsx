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

function getPyqShortBadge(title: string, idx: number): { label: string; number: string } {
  const m = title.match(/NORCET\s*(\d+)\s*(Prelims|Mains)?/i);
  if (!m) return { label: 'NORCET', number: String(idx + 1) };
  const num = m[1];
  const stage = m[2] ? (m[2].toLowerCase().startsWith('p') ? 'P' : 'M') : '';
  return {
    label: stage ? `NORCET ${m[2]}` : 'NORCET',
    number: `${num}${stage}`,
  };
}

export function MtTestCatalog({
  items,
  heading = 'ALL TESTS',
  subtitle = 'Attempt timed CBT mock tests, check all-India rankings, and review detailed solutions.',
  showAttemptedTab = false,
  showPurchasedFilter = false,
  buyingTestId = null,
  onBuyTest,
  emptyMessage = 'No mock tests match your current filter.',
}: MtTestCatalogProps) {
  const [search, setSearch] = useState('');
  const [topTab, setTopTab] = useState<'all' | 'attempted'>('all');
  const [pillFilter, setPillFilter] = useState<'all' | 'purchased' | 'bundle'>('all');
  const [activeBundle, setActiveBundle] = useState<MtCatalogItem | null>(null);
  const [selectedPyqId, setSelectedPyqId] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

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

  const primaryBundle = bundleOffers[0] ?? null;

  const pyqPapers = useMemo(
    () =>
      items
        .filter((i) => !i.isBundle && i.category === 'NORCET PYQ')
        .sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true })),
    [items]
  );

  const allTestsList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = items.filter((item) => {
      if (topTab === 'attempted') {
        if (item.isBundle || !item.attempted) return false;
      } else if (pillFilter === 'purchased') {
        if (item.isBundle || !item.owned) return false;
      } else if (pillFilter === 'bundle') {
        if (!item.isBundle) return false;
      } else {
        // ALL TESTS: show main tests (GIMS, NORCET Grand, etc.) + Bundle card (hide individual PYQs)
        if (!item.isBundle && item.category === 'NORCET PYQ') return false;
      }

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });

    return base.sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
  }, [items, search, topTab, pillFilter]);

  const filteredPyqPapers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pyqPapers;
    return pyqPapers.filter((p) => p.title.toLowerCase().includes(q));
  }, [pyqPapers, search]);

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
      // Ignore clipboard errors
    }
  }

  // ============================================================================
  // SCREEN 2: NORCET PYQ BUNDLE (3-Column Grid + Bottom Royal Blue CTA)
  // ============================================================================
  if (activeBundle) {
    const bundleTests = activeBundle.bundleTests ?? [];
    const displayPapers =
      filteredPyqPapers.length > 0
        ? filteredPyqPapers
        : bundleTests.map((bt) => ({
            id: bt.id,
            slug: '',
            title: bt.title,
            category: 'NORCET PYQ',
            duration_min: 90,
            question_count: 0,
            max_marks: 0,
            price_paise: bt.price_paise,
            owned: activeBundle.owned,
          }));

    const activeSelectedId = selectedPyqId || displayPapers[0]?.id || null;
    const selectedPaper = displayPapers.find((p) => p.id === activeSelectedId) ?? displayPapers[0];
    const bundlePriceRupees = Math.round(activeBundle.price_paise / 100);

    return (
      <div className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
        {/* Top Back + Search */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveBundle(null)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8F9FB] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-100"
          >
            ← Back to All Tests
          </button>
          <span className="rounded-full bg-[#007AFF]/10 px-3 py-1 text-[11px] font-bold text-[#007AFF]">
            {activeBundle.owned ? 'Bundle Unlocked ✓' : `₹${bundlePriceRupees} Bundle`}
          </span>
        </div>

        {/* Pill Search Bar */}
        <div className="relative">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Tests"
            className="h-11 w-full rounded-full border border-slate-200/80 bg-[#F2F4F7] pr-4 pl-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#007AFF] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Title + Subtle Divider */}
        <div className="border-b border-slate-200/80 pb-4">
          <h2 className="text-xl font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
            NORCET PYQ BUNDLE
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            {activeBundle.description ||
              `Select any of the ${displayPapers.length} included Previous Year NORCET Papers.`}
          </p>
        </div>

        {/* 3-Column iOS Test Grid */}
        <div className="grid grid-cols-3 gap-3">
          {displayPapers.map((paper, idx) => {
            const badge = getPyqShortBadge(paper.title, idx);
            const isSelected = activeBundle.owned && paper.id === activeSelectedId;
            return activeBundle.owned && paper.slug ? (
              <Link
                key={paper.id}
                href={`/mock-tests/exam/${paper.slug}`}
                className="flex flex-col items-center justify-center rounded-2xl border border-[#007AFF]/40 bg-[#007AFF]/5 px-2 py-5 text-center shadow-2xs transition hover:border-[#007AFF] hover:bg-[#007AFF]/10"
              >
                <span className="text-[10px] font-bold tracking-wider text-[#007AFF] uppercase">
                  {badge.label}
                </span>
                <span className="mt-1 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                  {badge.number}
                </span>
                <span className="mt-1.5 rounded-full bg-[#007AFF] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  Attempt →
                </span>
              </Link>
            ) : activeBundle.owned ? (
              <button
                key={paper.id}
                type="button"
                onClick={() => setSelectedPyqId(paper.id)}
                className={`flex flex-col items-center justify-center rounded-2xl px-2 py-5 text-center transition ${
                  isSelected
                    ? 'border-2 border-[#007AFF] bg-[#007AFF]/5 shadow-xs'
                    : 'border border-slate-200 bg-white shadow-2xs hover:border-slate-300'
                }`}
              >
                <span
                  className={`text-[10px] font-bold tracking-wider uppercase ${
                    isSelected ? 'text-[#007AFF]' : 'text-slate-500'
                  }`}
                >
                  {badge.label}
                </span>
                <span
                  className={`mt-1 text-2xl font-extrabold sm:text-3xl ${
                    isSelected ? 'text-[#007AFF]' : 'text-[#0F172A]'
                  }`}
                >
                  {badge.number}
                </span>
                {paper.question_count > 0 ? (
                  <span className="mt-1 text-[10px] font-medium text-slate-400">
                    {paper.question_count} Qs
                  </span>
                ) : null}
              </button>
            ) : (
              <div
                key={paper.id}
                className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-2 py-5 text-center shadow-2xs"
              >
                <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  {badge.label}
                </span>
                <span className="mt-1 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                  {badge.number}
                </span>
                {paper.question_count > 0 ? (
                  <span className="mt-1 text-[10px] font-medium text-slate-400">
                    {paper.question_count} Qs
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Bundle / Selected Paper Info Strip */}
        {activeBundle.owned && selectedPaper ? (
          <div className="rounded-2xl border border-slate-200/80 bg-[#F8F9FB] px-4 py-3 text-xs">
            <p className="font-bold text-[#0F172A]">{selectedPaper.title}</p>
            <p className="mt-0.5 text-slate-500">
              {selectedPaper.question_count > 0
                ? `${selectedPaper.question_count} Questions · ${selectedPaper.duration_min} Mins · Official Answer Key`
                : 'Included in this bundle'}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#007AFF]/20 bg-[#007AFF]/5 px-4 py-3 text-xs text-[#0F172A]">
            <p className="font-bold text-[#007AFF]">
              All {displayPapers.length} Papers Included in One Bundle
            </p>
            <p className="mt-0.5 text-slate-600">
              Single papers cannot be bought separately. One payment of ₹{bundlePriceRupees} unlocks all {displayPapers.length} NORCET PYQ papers together.
            </p>
          </div>
        )}

        {/* Bottom Royal Blue Pill CTA */}
        <div className="pt-1">
          {activeBundle.owned && selectedPaper?.slug ? (
            <Link
              href={`/mock-tests/exam/${selectedPaper.slug}`}
              className="flex h-12 w-full items-center justify-center rounded-full bg-[#007AFF] px-6 text-sm font-bold text-white shadow-md shadow-[#007AFF]/25 transition hover:bg-[#0066D6]"
            >
              Start Selected Paper →
            </Link>
          ) : onBuyTest ? (
            <button
              type="button"
              disabled={buyingTestId === activeBundle.id}
              onClick={() => onBuyTest(activeBundle)}
              className="flex h-12 w-full items-center justify-center rounded-full bg-[#007AFF] px-6 text-sm font-bold text-white shadow-md shadow-[#007AFF]/25 transition hover:bg-[#0066D6] disabled:opacity-60"
            >
              {buyingTestId === activeBundle.id
                ? 'Opening Cashfree...'
                : `Buy All ${displayPapers.length} Papers Bundle · ₹${bundlePriceRupees}`}
            </button>
          ) : (
            <Link
              href="/login"
              className="flex h-12 w-full items-center justify-center rounded-full bg-[#007AFF] px-6 text-sm font-bold text-white shadow-md shadow-[#007AFF]/25 transition hover:bg-[#0066D6]"
            >
              Login to Buy Bundle · ₹{bundlePriceRupees}
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // SCREEN 1: iOS HOME / ALL TESTS CATALOG
  // ============================================================================
  return (
    <div className="space-y-6">
      {/* iOS Search Bar */}
      <div className="relative">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search Tests"
          className="h-11 w-full rounded-full border border-slate-200/80 bg-[#F2F4F7] pr-4 pl-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#007AFF] focus:bg-white focus:outline-none"
        />
      </div>

      {/* Horizontal Row of 4 Circular Offer Widgets */}
      <div className="flex items-center gap-3.5 overflow-x-auto pb-1">
        {bundleOffers.length > 0 ? (
          bundleOffers.map((offer) => (
            <button
              key={offer.id}
              type="button"
              onClick={() => {
                setActiveBundle(offer);
                setSelectedPyqId(null);
              }}
              className="group flex shrink-0 flex-col items-center gap-1.5"
              title={`${offer.title} — ₹${Math.round(offer.price_paise / 100)}`}
            >
              <span className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#007AFF] bg-[#007AFF]/5 text-[#007AFF] shadow-xs transition group-hover:bg-[#007AFF] group-hover:text-white">
                <span className="text-[11px] font-extrabold tracking-wide uppercase">OFFER</span>
                <span className="text-[11px] font-bold">
                  ₹{Math.round(offer.price_paise / 100)}
                </span>
              </span>
            </button>
          ))
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#007AFF] bg-[#007AFF]/5 text-[11px] font-extrabold text-[#007AFF]">
            OFFER
          </div>
        )}

        {[1, 2, 3].slice(0, Math.max(0, 4 - Math.max(1, bundleOffers.length))).map((slot) => (
          <div
            key={slot}
            aria-hidden="true"
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-[#F8F9FB] text-sm font-semibold text-slate-300"
          >
            —
          </div>
        ))}
      </div>

      {/* Section Heading + Attempted Switch */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 pb-2.5">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-[#0F172A] sm:text-xl">
              {heading}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          </div>
          {showAttemptedTab ? (
            <button
              type="button"
              onClick={() => setTopTab((prev) => (prev === 'attempted' ? 'all' : 'attempted'))}
              className={`shrink-0 text-sm font-semibold transition-colors ${
                topTab === 'attempted' ? 'text-[#007AFF]' : 'text-slate-500 hover:text-[#0F172A]'
              }`}
            >
              Attempted
            </button>
          ) : null}
        </div>

        {/* Sub-Tabs: ALL TESTS | PURCHASED | BUNDLE */}
        <div className="flex flex-wrap items-center gap-5 border-b border-slate-200/80 text-xs font-bold tracking-wide">
          <button
            type="button"
            onClick={() => {
              setTopTab('all');
              setPillFilter('all');
            }}
            className={`relative pb-2.5 transition-colors ${
              topTab === 'all' && pillFilter === 'all'
                ? 'text-[#007AFF]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            ALL TESTS
            {topTab === 'all' && pillFilter === 'all' ? (
              <span className="absolute right-0 -bottom-px left-0 h-0.5 rounded-full bg-[#007AFF]" />
            ) : null}
          </button>

          {showPurchasedFilter ? (
            <button
              type="button"
              onClick={() => {
                setTopTab('all');
                setPillFilter('purchased');
              }}
              className={`relative pb-2.5 transition-colors ${
                topTab === 'all' && pillFilter === 'purchased'
                  ? 'text-[#007AFF]'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              PURCHASED ({items.filter((i) => i.owned && !i.isBundle).length})
              {topTab === 'all' && pillFilter === 'purchased' ? (
                <span className="absolute right-0 -bottom-px left-0 h-0.5 rounded-full bg-[#007AFF]" />
              ) : null}
            </button>
          ) : null}

          {primaryBundle ? (
            <button
              type="button"
              onClick={() => {
                setTopTab('all');
                setPillFilter('bundle');
              }}
              className={`relative pb-2.5 transition-colors ${
                topTab === 'all' && pillFilter === 'bundle'
                  ? 'text-[#007AFF]'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              BUNDLE
              {topTab === 'all' && pillFilter === 'bundle' ? (
                <span className="absolute right-0 -bottom-px left-0 h-0.5 rounded-full bg-[#007AFF]" />
              ) : null}
            </button>
          ) : null}
        </div>
      </div>

      {/* Test Cards Grid (iOS Rounded White Cards) */}
      {allTestsList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {emptyMessage}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {allTestsList.map((item) => {
            const isFree = item.price_paise === 0;
            const canStart = item.owned || isFree;
            const priceRupees = Math.round(item.price_paise / 100);

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md ${
                  item.isBundle
                    ? 'border-2 border-[#007AFF]'
                    : 'border border-slate-200/80'
                }`}
              >
                <div className="p-4">
                  {/* Category + Price Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase ${
                        item.isBundle
                          ? 'bg-[#007AFF]/10 text-[#007AFF]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.isBundle ? 'PREVIOUS YEAR' : item.category}
                    </span>

                    {canStart ? (
                      <span className="rounded-full bg-[#007AFF]/10 px-2.5 py-0.5 text-[10px] font-extrabold text-[#007AFF]">
                        {item.owned ? 'UNLOCKED' : 'FREE'}
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#007AFF] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                        ₹{priceRupees}
                      </span>
                    )}
                  </div>

                  {/* Card Title */}
                  {item.isBundle ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveBundle(item);
                        setSelectedPyqId(null);
                      }}
                      className="mt-3 line-clamp-2 min-h-[2.75rem] text-left text-[15px] leading-snug font-bold text-[#0F172A] hover:text-[#007AFF]"
                    >
                      {item.title}
                    </button>
                  ) : (
                    <h3 className="mt-3 line-clamp-2 min-h-[2.75rem] text-[15px] leading-snug font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                  )}

                  {/* Meta */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                    <span>
                      {item.isBundle
                        ? `${item.bundleTests?.length ?? item.question_count} Papers`
                        : `${item.question_count} Questions`}
                    </span>
                    {!item.isBundle ? (
                      <>
                        <span className="text-slate-300">·</span>
                        <span>{item.duration_min} Mins</span>
                        <span className="text-slate-300">·</span>
                        <span>{item.max_marks} Marks</span>
                      </>
                    ) : null}
                  </div>

                  {/* Action Row */}
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] font-medium text-slate-400">
                      {item.owned && item.purchase_date
                        ? `Unlocked ${formatShortDate(item.purchase_date)}`
                        : item.isBundle
                          ? 'Tap to view all papers'
                          : item.schedule_label || 'Always Available'}
                    </span>

                    {item.isBundle ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveBundle(item);
                          setSelectedPyqId(null);
                        }}
                        className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#007AFF] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#0066D6]"
                      >
                        {item.owned ? 'Open Bundle →' : `View Bundle`}
                      </button>
                    ) : canStart || !onBuyTest ? (
                      <Link
                        href={`/mock-tests/exam/${item.slug}`}
                        className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#007AFF] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#0066D6]"
                      >
                        {canStart ? 'Start Now' : `Unlock ₹${priceRupees}`}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={buyingTestId === item.id}
                        onClick={() => onBuyTest(item)}
                        className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#007AFF] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#0066D6] disabled:opacity-60"
                      >
                        {buyingTestId === item.id ? 'Opening...' : `Buy ₹${priceRupees}`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Subtle Bottom Strip */}
                {!item.isBundle ? (
                  <div className="flex items-center justify-between border-t border-slate-100 bg-[#F8F9FB] px-4 py-2 text-[11px] font-medium text-slate-500">
                    <span className="truncate">
                      {item.language_label || `English · ${item.category}`}
                    </span>
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/mock-tests/exam/${item.slug}/leaderboard`}
                        className="font-semibold text-slate-600 hover:text-[#007AFF]"
                      >
                        Ranks
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleShare(item)}
                        className="font-semibold text-slate-600 hover:text-[#007AFF]"
                      >
                        {copiedSlug === item.slug ? 'Copied!' : 'Share'}
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
