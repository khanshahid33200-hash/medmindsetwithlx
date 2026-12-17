import type { Metadata } from 'next';
import { MtStudentDashboard } from '@/components/mt/MtStudentDashboard';
import { getActiveAnnouncements, getPublishedPdfResources, getWebsiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Student Dashboard | MED MINDSET WITH LX',
  description:
    'Standalone student portal for mock tests, active exam resume, scorecards, rankings, and study materials.',
};

export default async function StandaloneStudentDashboardPage() {
  const [settings, announcements, pdfResources] = await Promise.all([
    getWebsiteSettings(),
    getActiveAnnouncements(),
    getPublishedPdfResources(),
  ]);

  return (
    <div className="min-h-screen bg-[#F4F8FB] text-[#0B1F3A]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B1F3A] text-xs font-extrabold text-[#E7D4A5]">
              LX
            </div>
            <div>
              <p className="text-sm font-bold text-[#0B1F3A]">{settings.site_name}</p>
              <p className="text-[11px] font-medium text-[#0D7A5F]">Student Dashboard</p>
            </div>
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-[#486581]">
            Student Portal
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <MtStudentDashboard announcements={announcements} pdfResources={pdfResources} />
      </main>
    </div>
  );
}
