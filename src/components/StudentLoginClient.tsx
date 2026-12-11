'use client';

import Link from 'next/link';
import { useState } from 'react';

export function StudentLoginClient() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [noticeVisible, setNoticeVisible] = useState(false);

  function handlePreviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNoticeVisible(true);
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-[#F8FAFC] p-7 shadow-2xs sm:p-8">
      <div className="mb-5 rounded-xl border border-[#D1FAE5] bg-[#EDF7F4] p-4 text-xs leading-relaxed text-[#095C47]">
        <p className="font-bold uppercase">Coming Soon — Phase 2</p>
        <p className="mt-1">
          Student accounts, examination history, and result dashboards are reserved for Phase 2.
          Authentication is not active yet.
        </p>
      </div>

      <h2 className="text-xl font-bold text-[#0B1F3A]">Sign In to Your Account</h2>
      <p className="mt-1 text-xs text-[#486581]">
        Preview of the Phase 2 student portal interface.
      </p>

      <form onSubmit={handlePreviewSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="student-email" className="block text-sm font-semibold text-[#0B1F3A]">
            Email Address
          </label>
          <input
            id="student-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@example.com"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="student-password" className="block text-sm font-semibold text-[#0B1F3A]">
            Password
          </label>
          <input
            id="student-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 font-medium text-[#243B53]">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Remember me
          </label>
          <button
            type="button"
            onClick={() => setNoticeVisible(true)}
            className="font-semibold text-[#0D7A5F] hover:underline"
          >
            Forgot password?
          </button>
        </div>

        <button
          type="submit"
          className="w-full rounded-full bg-[#0B1F3A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#243B53]"
        >
          Login (Coming Soon)
        </button>

        {noticeVisible ? (
          <div
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900"
          >
            Student login is disabled during Phase 1 and will be enabled when Phase 2 Mock Tests
            and Student Dashboards launch.
          </div>
        ) : null}
      </form>

      <div className="mt-6 border-t border-slate-200 pt-5 text-xs leading-relaxed text-[#486581]">
        <p className="font-semibold text-[#0B1F3A]">New Student Registration</p>
        <p className="mt-1">
          Student registration will open alongside Phase 2 Mock Tests. Meanwhile, all study PDFs,
          YouTube classes, and nursing updates are openly accessible without login.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link href="/pdfs" className="font-semibold text-[#0D7A5F] hover:underline">
            Explore PDFs →
          </Link>
          <Link href="/mock-tests" className="font-semibold text-[#0D7A5F] hover:underline">
            Mock Test Info →
          </Link>
        </div>
      </div>
    </div>
  );
}
