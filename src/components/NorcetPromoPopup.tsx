'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'norcet_popup_dismissed';

export function NorcetPromoPopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === '1') return;
    } catch {
      // Ignore sessionStorage restrictions
    }
    const timer = setTimeout(() => {
      setOpen(true);
    }, 350);
    return () => clearTimeout(timer);
  }, []);

  function dismiss() {
    setOpen(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {}
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="norcet-popup-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Top Banner */}
        <div className="bg-gradient-to-r from-[#0B1F3A] to-[#0D7A5F] px-6 py-5 text-white">
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close popup"
            className="absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-sm font-bold text-white transition-colors hover:bg-white/25"
          >
            ✕
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-extrabold tracking-wider text-[#E7D4A5] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
            Live Now
          </span>
          <h2 id="norcet-popup-title" className="mt-2 text-xl font-extrabold tracking-tight">
            NORCET Mock Test — Attempt Now
          </h2>
          <p className="mt-1 text-xs text-slate-200">
            100 MCQs (80 Nursing + 20 Non-Nursing) · 90 Mins · ₹10 INR
          </p>
        </div>

        {/* 4-Step Instructions */}
        <div className="space-y-4 p-6">
          <p className="text-xs font-bold tracking-wider text-[#627D98] uppercase">
            How to Join in 4 Simple Steps
          </p>
          <ol className="space-y-2.5 text-sm text-[#0B1F3A]">
            <li className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0D7A5F] text-xs font-extrabold text-white">
                1
              </span>
              <span className="font-semibold">Login (Continue with Google)</span>
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0D7A5F] text-xs font-extrabold text-white">
                2
              </span>
              <span className="font-semibold">Click Mock Test (MY MOCK TESTS)</span>
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0D7A5F] text-xs font-extrabold text-white">
                3
              </span>
              <span className="font-semibold">Select Test &amp; Pay Fee (₹10)</span>
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0D7A5F] text-xs font-extrabold text-white">
                4
              </span>
              <span className="font-semibold">Attempt Test &amp; View Rank</span>
            </li>
          </ol>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <Link
              href="/login"
              onClick={dismiss}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[#0D7A5F] px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#095C47]"
            >
              Attempt Now →
            </Link>
            <button
              type="button"
              onClick={dismiss}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-slate-300 px-5 text-xs font-semibold text-[#486581] hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
