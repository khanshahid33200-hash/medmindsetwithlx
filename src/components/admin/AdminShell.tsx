'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BrandMark } from '@/components/BrandMark';
import { signOutAdminAction } from '@/lib/admin-actions';

interface AdminShellProps {
  adminName: string;
  adminEmail: string;
  siteName: string;
  children: React.ReactNode;
}

const ADMIN_NAV = [
  { href: '/mrshahidbabu', label: 'Dashboard' },
  { href: '/mrshahidbabu/homepage', label: 'Homepage' },
  { href: '/mrshahidbabu/about', label: 'About Us & Legal' },
  { href: '/mrshahidbabu/videos', label: 'YouTube Videos' },
  { href: '/mrshahidbabu/pdfs', label: 'PDF Resources' },
  { href: '/mrshahidbabu/mock-tests', label: 'Mock Test Management' },
  { href: '/mrshahidbabu/students', label: 'Registered Students' },
  { href: '/mrshahidbabu/test-series', label: 'Test Series' },
  { href: '/mrshahidbabu/announcements', label: 'Updates' },
  { href: '/mrshahidbabu/categories', label: 'Categories' },
  { href: '/mrshahidbabu/contact', label: 'Contact Messages' },
  { href: '/mrshahidbabu/settings', label: 'Settings, Social & SEO' },
];

export function AdminShell({ adminName, adminEmail, siteName, children }: AdminShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0B1F3A]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((p) => !p)}
              className="inline-flex items-center rounded-md border border-slate-300 p-2 text-[#0B1F3A] lg:hidden"
              aria-label="Toggle admin sidebar"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
              </svg>
            </button>
            <Link href="/mrshahidbabu">
              <BrandMark siteName={siteName} tagline="Super Admin Panel" compact />
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="hidden rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#243B53] hover:bg-slate-50 sm:inline-flex"
            >
              View Public Site ↗
            </Link>
            <div className="hidden text-right text-xs sm:block">
              <p className="font-semibold text-[#0B1F3A]">{adminName}</p>
              <p className="text-[#627D98]">{adminEmail}</p>
            </div>
            <form action={signOutAdminAction}>
              <button
                type="submit"
                className="rounded-md bg-[#0B1F3A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#243B53]"
              >
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside
          className={`${
            sidebarOpen ? 'block' : 'hidden'
          } fixed inset-y-0 left-0 top-[61px] z-20 w-64 overflow-y-auto border-r border-slate-200 bg-white p-4 lg:static lg:block lg:min-h-[calc(100vh-61px)]`}
        >
          <p className="px-3 text-[11px] font-semibold tracking-wider text-[#627D98] uppercase">
            CMS Modules
          </p>
          <nav className="mt-2 space-y-1" aria-label="Admin Navigation">
            {ADMIN_NAV.map((item) => {
              const active =
                item.href === '/mrshahidbabu'
                  ? pathname === '/mrshahidbabu'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#EDF7F4] font-semibold text-[#095C47]'
                      : 'text-[#243B53] hover:bg-slate-100 hover:text-[#0B1F3A]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs text-[#486581]">
            <p className="font-semibold text-[#0B1F3A]">Phase 1 Scope</p>
            <p className="mt-1">
              Public website &amp; CMS only. Mock test engine reserved for Phase 2.
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
