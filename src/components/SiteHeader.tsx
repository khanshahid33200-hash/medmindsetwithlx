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
  { href: '/login', label: 'Login' },
  { href: '/contact', label: 'Contact Us' },
];

export function SiteHeader({ settings, latestAnnouncement }: SiteHeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      {latestAnnouncement ? (
        <div className="border-b border-slate-200 bg-[#0B1F3A] text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-1.5 text-xs sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex shrink-0 items-center rounded bg-[#0D7A5F] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
                Latest Update
              </span>
              <p className="truncate font-medium text-slate-100">{latestAnnouncement.title}</p>
            </div>
            <Link
              href="/updates"
              className="shrink-0 font-semibold text-[#6EE7B7] underline-offset-4 hover:underline"
            >
              Read notice →
            </Link>
          </div>
        </div>
      ) : null}

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="shrink-0" onClick={() => setMenuOpen(false)}>
          <BrandMark
            siteName={settings.site_name}
            tagline={settings.tagline}
            logoUrl={settings.logo_url}
          />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'font-semibold text-[#0D7A5F]'
                    : 'text-[#243B53] hover:text-[#0B1F3A]'
                }`}
              >
                {link.label}
                {isActive ? (
                  <span className="absolute right-3 bottom-0 left-3 h-0.5 rounded-full bg-[#0D7A5F]" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            href="/pdfs"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0D7A5F] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#095C47]"
          >
            Explore PDFs
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md border border-slate-300 p-2 text-[#0B1F3A] lg:hidden"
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
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={`rounded-md px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-[#EDF7F4] font-semibold text-[#095C47]'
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
              className="mt-2 inline-flex items-center justify-center rounded-full bg-[#0D7A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#095C47]"
            >
              Explore PDFs →
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
