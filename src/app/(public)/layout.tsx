import { NorcetPromoPopup } from '@/components/NorcetPromoPopup';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { getActiveAnnouncements, getWebsiteSettings } from '@/lib/data';

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, announcements] = await Promise.all([
    getWebsiteSettings(),
    getActiveAnnouncements(),
  ]);

  const latestAnnouncement = announcements[0] ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader settings={settings} latestAnnouncement={latestAnnouncement} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
      <NorcetPromoPopup />
    </div>
  );
}
