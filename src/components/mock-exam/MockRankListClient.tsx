'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { MeritListResponse } from '@/lib/mock-exam';

interface MockRankListClientProps {
  slug: string;
  initialAttemptId?: string;
}

export function MockRankListClient({ slug, initialAttemptId = '' }: MockRankListClientProps) {
  const [data, setData] = useState<MeritListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const fetchRanks = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    let aid = initialAttemptId;
    if (!aid) {
      try {
        aid = localStorage.getItem(`mm_last_attempt_${slug}`) || '';
      } catch {}
    }
    try {
      const res = await fetch(
        `/api/mock-exam?slug=${encodeURIComponent(slug)}&ranks=1&details=1${
          aid ? `&attemptId=${encodeURIComponent(aid)}` : ''
        }`
      );
      if (res.ok) {
        const json = (await res.json()) as MeritListResponse;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [initialAttemptId, slug]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      let aid = initialAttemptId;
      if (!aid) {
        try {
          aid = localStorage.getItem(`mm_last_attempt_${slug}`) || '';
        } catch {}
      }
      try {
        const res = await fetch(
          `/api/mock-exam?slug=${encodeURIComponent(slug)}&ranks=1&details=1${
            aid ? `&attemptId=${encodeURIComponent(aid)}` : ''
          }`
        );
        if (!cancelled && res.ok) {
          const json = (await res.json()) as MeritListResponse;
          setData(json);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [initialAttemptId, slug]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    if (!q) return data.ranks;
    return data.ranks.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.city && r.city.toLowerCase().includes(q)) ||
        String(r.rank) === q
    );
  }, [data, query]);

  const top5 = data ? data.ranks.slice(0, 5) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Live Merit List
          </span>
          <h2 className="mt-2 text-2xl font-bold text-[#0B1F3A]">
            {data?.title || 'GIMS Mock Test – 1'}
          </h2>
          <p className="text-xs text-[#627D98]">
            {data ? `${data.totalRanked} ranked students · Total Marks: ${data.total}` : 'Loading...'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void fetchRanks(true)}
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
          >
            Refresh Ranks
          </button>
          <Link
            href={`/mock-tests/${slug}`}
            className="rounded-full bg-[#0D7A5F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#095C47]"
          >
            Take / Resume Test →
          </Link>
        </div>
      </div>

      {data?.myRank ? (
        <div className="rounded-2xl border border-[#BFE3D8] bg-[#EDF7F4] p-4 text-sm text-[#0B1F3A]">
          Your Live Merit Rank: <strong className="text-lg text-[#095C47]">#{data.myRank}</strong>{' '}
          out of {data.totalRanked} students.
        </div>
      ) : null}

      {top5.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {top5.map((row, idx) => (
            <div
              key={`${row.rank}-${row.name}-${idx}`}
              className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm backdrop-blur-xl"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#0B1F3A] px-2.5 py-0.5 text-xs font-bold text-white">
                  #{row.rank}
                </span>
                <span className="text-sm font-extrabold text-[#0D7A5F]">{row.score}</span>
              </div>
              <p className="mt-2.5 truncate text-sm font-bold text-[#0B1F3A]">{row.name}</p>
              <p className="truncate text-xs text-[#627D98]">{row.city || 'India'}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-lg backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by student name, city, or rank..."
            className="w-full rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none sm:max-w-sm"
          />
          <span className="text-xs font-medium text-[#627D98]">
            Showing {filtered.length} entries
          </span>
        </div>

        {loading && !data ? (
          <p className="py-8 text-center text-sm text-[#627D98]">Loading rank list...</p>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#627D98]">
            No submitted attempts yet. Be the first to take the test!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-[#627D98] uppercase">
                  <th className="px-3 py-2.5">Rank</th>
                  <th className="px-3 py-2.5">Student Name</th>
                  <th className="px-3 py-2.5">City</th>
                  <th className="px-3 py-2.5 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((row, idx) => (
                  <tr key={`${row.rank}-${row.name}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3 font-bold text-[#0B1F3A]">#{row.rank}</td>
                    <td className="px-3 py-3 font-semibold text-[#0B1F3A]">
                      {row.name}
                      {row.reattempted ? (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Reattempted
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 text-[#486581]">{row.city || '—'}</td>
                    <td className="px-3 py-3 text-right font-bold text-[#0D7A5F]">{row.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
