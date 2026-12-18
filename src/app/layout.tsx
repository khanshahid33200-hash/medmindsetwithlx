import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Source_Serif_4 } from 'next/font/google';
import { getWebsiteSettings } from '@/lib/data';
import { getSiteUrl } from '@/lib/env';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getWebsiteSettings();
  const siteUrl = getSiteUrl();

  const adsenseId = (process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID || '').trim();

  return {
    metadataBase: new URL(siteUrl),
    other: adsenseId ? { 'google-adsense-account': adsenseId } : undefined,
    title: {
      default: settings.seo_title,
      template: `%s | ${settings.site_name}`,
    },
    description: settings.seo_description,
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: siteUrl,
      siteName: settings.site_name,
      title: settings.seo_title,
      description: settings.seo_description,
      images: [
        {
          url: '/og-preview.png',
          width: 1200,
          height: 630,
          alt: `${settings.site_name} — Nursing Education & Govt. Exam Preparation`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: settings.seo_title,
      description: settings.seo_description,
      images: ['/og-preview.png'],
    },
    icons: settings.favicon_url
      ? {
          icon: settings.favicon_url,
          shortcut: settings.favicon_url,
        }
      : undefined,
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${sourceSerif.variable}`}
    >
      <body className="min-h-screen bg-white text-[#0B1F3A] antialiased">{children}</body>
    </html>
  );
}
