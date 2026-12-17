import Link from 'next/link';
import { SyncYouTubeButton } from '@/components/admin/SyncYouTubeButton';
import { formatPublishedDate } from '@/components/VideoCard';
import { getAdminDashboardOverview } from '@/lib/admin-data';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  await requireSuperAdmin();
  const overview = await getAdminDashboardOverview();

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-[#486581]">
            Manage {overview.settings.site_name} public pages, PDFs, videos, test series, updates,
            and inquiries.
          </p>
        </div>
        <SyncYouTubeButton />
      </div>

      {/* 6 Overview Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-[#627D98] uppercase">Published Videos</p>
          <p className="mt-2 text-3xl font-bold text-[#0B1F3A]">{overview.visibleVideosCount}</p>
          <p className="mt-1 text-xs text-[#486581]">
            {overview.totalVideosCount} total synced from YouTube
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-[#627D98] uppercase">PDF Resources</p>
          <p className="mt-2 text-3xl font-bold text-[#0B1F3A]">{overview.publishedPdfsCount}</p>
          <p className="mt-1 text-xs text-[#486581]">
            {overview.totalPdfsCount} total Google Drive resources
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-[#627D98] uppercase">Updates &amp; Notices</p>
          <p className="mt-2 text-3xl font-bold text-[#0B1F3A]">
            {overview.publishedAnnouncementsCount}
          </p>
          <p className="mt-1 text-xs text-[#486581]">
            {overview.totalAnnouncementsCount} total announcements
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-[#627D98] uppercase">Test Series Cards</p>
          <p className="mt-2 text-3xl font-bold text-[#0B1F3A]">
            {overview.visibleTestSeriesCount}
          </p>
          <p className="mt-1 text-xs text-[#486581]">Visible informational cards</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-[#627D98] uppercase">Unread Messages</p>
          <p className="mt-2 text-3xl font-bold text-[#0D7A5F]">{overview.unreadMessagesCount}</p>
          <p className="mt-1 text-xs text-[#486581]">From Contact Us / Have a Doubt</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-[#627D98] uppercase">Last YouTube Sync</p>
          <p className="mt-2 text-base font-bold text-[#0B1F3A]">
            {overview.settings.last_youtube_sync_at
              ? formatPublishedDate(overview.settings.last_youtube_sync_at)
              : 'Not synced yet'}
          </p>
          <p className="mt-1 text-xs text-[#486581]">
            Status: {overview.settings.youtube_sync_status || 'never'}
          </p>
        </div>
      </div>

      {/* Quick Links & Recent Contact Messages */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-[#0B1F3A]">Quick Management</h2>
          <div className="mt-4 grid gap-2.5">
            {[
              { href: '/mrshahidbabu/homepage', title: 'Edit Homepage & Teacher Photo' },
              { href: '/mrshahidbabu/about', title: 'Edit About Us, Founder & Legal Pages' },
              { href: '/mrshahidbabu/pdfs', title: 'Manage Google Drive PDF Library' },
              { href: '/mrshahidbabu/mock-tests', title: 'Manage Mock Tests & Analytics' },
              { href: '/mrshahidbabu/test-series', title: 'Manage Test Series Cards' },
              { href: '/mrshahidbabu/videos', title: 'Sync & Feature YouTube Videos' },
              { href: '/mrshahidbabu/announcements', title: 'Publish or Schedule Updates' },
              { href: '/mrshahidbabu/settings', title: 'Logo, Social URLs, SEO & Footer' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-[#243B53] hover:border-[#0D7A5F] hover:bg-[#F8FAFC]"
              >
                <span>{item.title}</span>
                <span className="text-[#0D7A5F]">→</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B1F3A]">Recent Contact Messages</h2>
            <Link href="/mrshahidbabu/contact" className="text-xs font-semibold text-[#0D7A5F] hover:underline">
              View all →
            </Link>
          </div>

          {overview.recentMessages.length > 0 ? (
            <div className="mt-4 divide-y divide-slate-100">
              {overview.recentMessages.map((msg) => (
                <div key={msg.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#0B1F3A]">
                      {msg.name}{' '}
                      <span className="font-normal text-[#486581]">({msg.email})</span>
                    </p>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase ${
                        msg.status === 'unread'
                          ? 'bg-[#EDF7F4] text-[#095C47]'
                          : 'bg-slate-100 text-[#486581]'
                      }`}
                    >
                      {msg.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#243B53]">
                    [{msg.category}] {msg.subject}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[#627D98]">{msg.message}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#486581]">No contact messages received yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
