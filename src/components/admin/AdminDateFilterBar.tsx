'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export type AdminDateRangePreset = 'all' | 'today' | 'yesterday' | '7d' | 'month' | 'custom';

interface AdminDateFilterBarProps {
  range: AdminDateRangePreset;
  fromDate: string;
  toDate: string;
}

const PRESETS: Array<{ id: AdminDateRangePreset; label: string }> = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: 'Last 7 Days' },
  { id: 'month', label: 'Current Month' },
  { id: 'custom', label: 'Custom' },
];

export function AdminDateFilterBar({ range, fromDate, toDate }: AdminDateFilterBarProps) {
  const router = useRouter();
  const [customFrom, setCustomFrom] = useState(fromDate);
  const [customTo, setCustomTo] = useState(toDate);
  const [showCustom, setShowCustom] = useState(range === 'custom');

  function applyPreset(preset: AdminDateRangePreset) {
    if (preset === 'custom') {
      setShowCustom(true);
      return;
    }
    setShowCustom(false);
    if (preset === 'all') {
      router.push('/mrshahidbabu');
    } else {
      router.push(`/mrshahidbabu?range=${preset}`);
    }
  }

  function applyCustom(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set('range', 'custom');
    if (customFrom) params.set('from', customFrom);
    if (customTo) params.set('to', customTo);
    router.push(`/mrshahidbabu?${params.toString()}`);
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold tracking-wider text-[#627D98] uppercase">
          Filter Dashboard by Date
        </span>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const active = showCustom ? p.id === 'custom' : range === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#0B1F3A] text-white'
                    : 'border border-slate-200 bg-slate-50 text-[#243B53] hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {showCustom ? (
        <form
          onSubmit={applyCustom}
          className="mt-3 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-3"
        >
          <div>
            <label className="block text-[11px] font-semibold text-[#627D98]">From Date</label>
            <input
              type="date"
              required
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#0B1F3A]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#627D98]">To Date</label>
            <input
              type="date"
              required
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#0B1F3A]"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#0D7A5F] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#095C47]"
          >
            Apply Range
          </button>
        </form>
      ) : null}
    </div>
  );
}
