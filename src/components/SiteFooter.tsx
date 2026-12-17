import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import type { WebsiteSettings } from '@/types/database';

interface SiteFooterProps {
  settings: WebsiteSettings;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-[#162C46] bg-[#071426] text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12 md:items-start">
          <div className="md:col-span-4">
            <div className="inline-flex rounded-xl bg-white px-3.5 py-2.5 shadow-sm">
              <BrandMark
                siteName={settings.site_name}
                tagline={settings.tagline}
                logoUrl={settings.logo_url}
                compact
              />
            </div>
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-slate-400">
              {settings.footer_about}
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] font-bold tracking-[0.18em] text-[#E7D4A5] uppercase">
              Quick Links
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
              <Link href="/" className="text-slate-300 transition-colors hover:text-white">
                Home
              </Link>
              <Link href="/mock-tests" className="text-slate-300 transition-colors hover:text-white">
                Mock Tests
              </Link>
              <Link href="/about" className="text-slate-300 transition-colors hover:text-white">
                About Us
              </Link>
              <Link href="/login" className="text-slate-300 transition-colors hover:text-white">
                Student Login
              </Link>
              <Link href="/pdfs" className="text-slate-300 transition-colors hover:text-white">
                Study PDFs
              </Link>
              <Link href="/videos" className="text-slate-300 transition-colors hover:text-white">
                Video Library
              </Link>
              <Link href="/updates" className="text-slate-300 transition-colors hover:text-white">
                Updates
              </Link>
              <Link href="/contact" className="text-slate-300 transition-colors hover:text-white">
                Contact Us
              </Link>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] font-bold tracking-[0.18em] text-[#E7D4A5] uppercase">
              Connect
            </h3>
            <p className="mt-4 text-xs text-slate-300">
              <a
                href={`mailto:${settings.contact_email}`}
                className="underline-offset-4 hover:text-white hover:underline"
              >
                {settings.contact_email}
              </a>
            </p>
            {settings.contact_phone ? (
              <p className="mt-1 text-xs text-slate-400">{settings.contact_phone}</p>
            ) : null}

            <div className="mt-4 flex items-center gap-2.5">
              <a
                href={settings.youtube_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition-colors hover:border-[#DC2626] hover:bg-[#DC2626]"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
                </svg>
              </a>
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition-colors hover:border-[#E1306C] hover:bg-[#E1306C]"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="2" width="20" height="20" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                </svg>
              </a>
              <a
                href={settings.whatsapp_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition-colors hover:border-[#16A34A] hover:bg-[#16A34A]"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.5-.1-1.1-.3-1.9-.7-3.3-1.4-5.5-4.8-5.7-5-.2-.3-1.4-1.8-1.4-3.5s.9-2.5 1.2-2.8c.3-.3.7-.4.9-.4h.7c.2 0 .5-.1.8.6.3.7 1 2.4 1.1 2.6.1.2.1.4 0 .6-.1.2-.2.4-.4.6-.2.2-.3.4-.5.6-.2.2-.3.4-.1.7.2.3.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.9 1.8.3.2.5.1.7-.1.2-.2.8-1 1.1-1.3.2-.3.5-.3.8-.2.3.1 2.1 1 2.4 1.2.4.2.6.3.7.4.1.2.1.9-.1 1.5Z" />
                </svg>
              </a>
            </div>
          </div>

          <div className="md:col-span-2 md:text-right">
            <h3 className="text-[11px] font-bold tracking-[0.18em] text-[#E7D4A5] uppercase">
              Policies
            </h3>
            <div className="mt-4 flex flex-col gap-2 text-xs text-slate-300">
              <Link href="/terms-and-conditions" className="hover:text-white">
                Terms &amp; Conditions
              </Link>
              <Link href="/refund-policy" className="hover:text-white">
                Refunds &amp; Cancellations
              </Link>
              <Link href="/privacy-policy" className="hover:text-white">
                Privacy Policy
              </Link>
              <Link href="/disclaimer" className="hover:text-white">
                Disclaimer
              </Link>
              <Link href="/contact" className="hover:text-white">
                Contact Us
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-[11px] text-slate-400 sm:flex-row sm:items-center">
          <p>
            © {currentYear} {settings.footer_copyright}
          </p>
          <p>
            Educational content only. Always verify official examination notifications.
          </p>
        </div>
      </div>
    </footer>
  );
}
