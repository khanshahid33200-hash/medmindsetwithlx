'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface LeaderboardEntry {
  rank: number;
  display_name: string;
  score: number;
  correct: number;
  wrong: number;
  submitted_at: string;
}

export function MtLeaderboardClient({ slug }: { slug: string }) {
  const [testId, setTestId] = useState<string | null>(null);
  const [title, setTitle] = useState('Mock Test Leaderboard');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<{ rank: number | null; score: number | null; total: number } | null>(
    null
  );
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const tRes = await fetch(`/api/mt/tests/${encodeURIComponent(slug)}`);
        const tJson = (await tRes.json()) as {
          test?: { id: string; title: string };
          error?: { message: string };
        };
        if (!active) return;
        if (!tRes.ok || !tJson.test) {
          setError(tJson.error?.message || 'Test not found.');
          setLoading(false);
          return;
        }
        setTestId(tJson.test.id);
        setTitle(tJson.test.title);
      } catch {
        if (active) {
          setError('Could not load leaderboard.');
          setLoading(false);
        }
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!testId) return;
    let active = true;
    async function loadBoard() {
      try {
        const [lbRes, mrRes] = await Promise.all([
          fetch(`/api/mt/tests/${testId}/leaderboard?page=${page}`),
          fetch(`/api/mt/tests/${testId}/my-rank`),
        ]);
        if (!active) return;
        if (lbRes.status === 401) {
          setError('Please sign in with Google to view the leaderboard.');
          return;
        }
        const lbJson = (await lbRes.json()) as {
          entries?: LeaderboardEntry[];
          total?: number;
          error?: { message: string };
        };
        if (lbRes.ok && lbJson.entries) {
          setEntries(lbJson.entries);
          setTotal(lbJson.total ?? 0);
        } else if (lbJson.error) {
          setError(lbJson.error.message);
        }

        if (mrRes.ok) {
          const mrJson = (await mrRes.json()) as {
            rank: number | null;
            score: number | null;
            total: number;
          };
          setMyRank(mrJson);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadBoard();
    return () => {
      active = false;
    };
  }, [page, testId]);

  const totalPages = Math.max(1, Math.ceil(total / 50));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">{title} — Leaderboard</h1>
          <p className="text-xs text-[#627D98]">
            Official first-attempt competition ranking ({total} students)
          </p>
        </div>
        <Link
          href={`/mock-tests/exam/${slug}`}
          className="min-h-[40px] inline-flex items-center rounded-full bg-[#0D7A5F] px-5 text-xs font-semibold text-white"
        >
          Open Test →
        </Link>
      </div>

      {myRank?.rank ? (
        <div className="rounded-2xl border border-[#BFE3D8] bg-[#EDF7F4] p-4 text-sm text-[#0B1F3A]">
          Your Official Rank: <strong className="text-lg text-[#095C47]">#{myRank.rank}</strong> of{' '}
          {myRank.total} (Score: <strong>{myRank.score}</strong>)
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          {error}
        </div>
      ) : loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-[#486581]">
          Loading leaderboard...
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-[#627D98]">
          No official ranked attempts yet.
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-[#627D98] uppercase">
                  <th className="px-3 py-2.5">Rank</th>
                  <th className="px-3 py-2.5">Student</th>
                  <th className="px-3 py-2.5 text-right">Correct</th>
                  <th className="px-3 py-2.5 text-right">Wrong</th>
                  <th className="px-3 py-2.5 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((row, idx) => (
                  <tr key={`${row.rank}-${idx}`} className="hover:bg-slate-50">
                    <td className="px-3 py-3 font-bold text-[#0B1F3A]">#{row.rank}</td>
                    <td className="px-3 py-3 font-semibold text-[#0B1F3A]">{row.display_name}</td>
                    <td className="px-3 py-3 text-right text-emerald-700">{row.correct}</td>
                    <td className="px-3 py-3 text-right text-rose-700">{row.wrong}</td>
                    <td className="px-3 py-3 text-right font-bold text-[#0D7A5F]">{row.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-full border border-slate-300 px-4 py-1.5 font-semibold disabled:opacity-40"
              >
                ← Previous
              </button>
              <span className="text-[#627D98]">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-full border border-slate-300 px-4 py-1.5 font-semibold disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
