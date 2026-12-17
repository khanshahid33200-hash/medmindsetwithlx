'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BrandMark } from '@/components/BrandMark';
import type { Announcement, WebsiteSettings } from '@/types/database';

interface SiteHeaderProps {
  settings: WebsiteSettings;
  latestAnnouncement?: Announcement | null;
}

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/pdfs', label: 'PDFs' },
  { href: '/updates', label: 'Updates' },
  { href: '/mock-tests', label: 'Mock Tests' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/login', label: 'Login' },
  { href: '/contact', label: 'Contact Us' },
];

export function SiteHeader({ settings, latestAnnouncement }: SiteHeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40">
      {latestAnnouncement ? (
        <div className="bg-[#061121] text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-1.5 text-xs sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#E7D4A5] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                Bulletin
              </span>
              <p className="truncate font-medium text-slate-200">{latestAnnouncement.title}</p>
            </div>
            <Link
              href="/updates"
              className="shrink-0 font-semibold text-[#E7D4A5] underline-offset-4 hover:underline"
            >
              Read notice →
            </Link>
          </div>
        </div>
      ) : null}

      <div className="border-b border-white/70 bg-white/72 shadow-[0_8px_30px_-16px_rgba(6,17,33,0.12)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="shrink-0" onClick={() => setMenuOpen(false)}>
            <BrandMark
              siteName={settings.site_name}
              tagline={settings.tagline}
              logoUrl={settings.logo_url}
            />
          </Link>

          <nav
            className="hidden items-center gap-1 rounded-full border border-[#E5E2DC]/80 bg-white/70 px-2 py-1 shadow-2xs backdrop-blur-md lg:flex"
            aria-label="Primary Navigation"
          >
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] transition-all ${
                    isActive
                      ? 'bg-[#061121] font-semibold text-white shadow-2xs'
                      : 'font-medium text-[#243B53] hover:bg-white hover:text-[#061121]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <Link
              href="/pdfs"
              className="inline-flex items-center gap-2 rounded-full bg-[#0B6E53] px-5 py-2 text-[13px] font-semibold text-white shadow-sm transition-all hover:bg-[#08543f]"
            >
              Explore PDFs
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <button
            type="button"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white/80 p-2 text-[#061121] lg:hidden"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>
        </div>

        {menuOpen ? (
          <div className="border-t border-slate-200/70 bg-white/95 px-4 py-4 backdrop-blur-xl lg:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
              {NAV_LINKS.map((link) => {
                const isActive =
                  link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className={`rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-[#061121] font-semibold text-white'
                        : 'text-[#243B53] hover:bg-slate-100'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/pdfs"
                onClick={() => setMenuOpen(false)}
                className="mt-2 inline-flex items-center justify-center rounded-full bg-[#0B6E53] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#08543f]"
              >
                Explore PDFs →
              </Link>
            </nav>
          </div>
        ) : null}
      </div>
    </header>
  );
}
