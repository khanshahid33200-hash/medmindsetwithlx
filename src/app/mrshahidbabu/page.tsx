import Link from 'next/link';
import {
  AdminDateFilterBar,
  type AdminDateRangePreset,
} from '@/components/admin/AdminDateFilterBar';
import { AdminPaidStudentsCard } from '@/components/admin/AdminPaidStudentsCard';
import { AdminRevenueLedgerCard } from '@/components/admin/AdminRevenueLedgerCard';
import { SyncYouTubeButton } from '@/components/admin/SyncYouTubeButton';
import { formatPublishedDate } from '@/components/VideoCard';
import { getAdminDashboardOverview } from '@/lib/admin-data';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function resolveIstDateBounds(
  rangeRaw: string | undefined,
  fromRaw: string | undefined,
  toRaw: string | undefined
): {
  range: AdminDateRangePreset;
  fromDate: string;
  toDate: string;
  startIso: string | null;
  endIso: string | null;
  label: string;
} {
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const nowIst = new Date(Date.now() + istOffsetMs);
  const y = nowIst.getUTCFullYear();
  const m = String(nowIst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(nowIst.getUTCDate()).padStart(2, '0');
  const todayStr = `${y}-${m}-${d}`;

  const toUtcStart = (dateStr: string) => new Date(`${dateStr}T00:00:00+05:30`).toISOString();
  const toUtcEnd = (dateStr: string) => new Date(`${dateStr}T23:59:59.999+05:30`).toISOString();

  const validRange: AdminDateRangePreset =
    rangeRaw === 'today' ||
    rangeRaw === 'yesterday' ||
    rangeRaw === '7d' ||
    rangeRaw === 'month' ||
    rangeRaw === 'custom'
      ? rangeRaw
      : 'all';

  if (validRange === 'today') {
    return {
      range: 'today',
      fromDate: todayStr,
      toDate: todayStr,
      startIso: toUtcStart(todayStr),
      endIso: toUtcEnd(todayStr),
      label: 'Today',
    };
  }
  if (validRange === 'yesterday') {
    const yest = new Date(nowIst.getTime() - 24 * 60 * 60 * 1000);
    const yStr = `${yest.getUTCFullYear()}-${String(yest.getUTCMonth() + 1).padStart(2, '0')}-${String(yest.getUTCDate()).padStart(2, '0')}`;
    return {
      range: 'yesterday',
      fromDate: yStr,
      toDate: yStr,
      startIso: toUtcStart(yStr),
      endIso: toUtcEnd(yStr),
      label: 'Yesterday',
    };
  }
  if (validRange === '7d') {
    const seven = new Date(nowIst.getTime() - 6 * 24 * 60 * 60 * 1000);
    const sStr = `${seven.getUTCFullYear()}-${String(seven.getUTCMonth() + 1).padStart(2, '0')}-${String(seven.getUTCDate()).padStart(2, '0')}`;
    return {
      range: '7d',
      fromDate: sStr,
      toDate: todayStr,
      startIso: toUtcStart(sStr),
      endIso: toUtcEnd(todayStr),
      label: 'Last 7 Days',
    };
  }
  if (validRange === 'month') {
    const monthStart = `${y}-${m}-01`;
    return {
      range: 'month',
      fromDate: monthStart,
      toDate: todayStr,
      startIso: toUtcStart(monthStart),
      endIso: toUtcEnd(todayStr),
      label: 'Current Month',
    };
  }
  if (validRange === 'custom' && fromRaw && toRaw) {
    return {
      range: 'custom',
      fromDate: fromRaw,
      toDate: toRaw,
      startIso: toUtcStart(fromRaw),
      endIso: toUtcEnd(toRaw),
      label: `${fromRaw} to ${toRaw}`,
    };
  }
  return {
    range: 'all',
    fromDate: todayStr,
    toDate: todayStr,
    startIso: null,
    endIso: null,
    label: 'All Time',
  };
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  await requireSuperAdmin();
  const sp = await searchParams;
  const bounds = resolveIstDateBounds(sp.range, sp.from, sp.to);
  const overview = await getAdminDashboardOverview({
    startIso: bounds.startIso,
    endIso: bounds.endIso,
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A]">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-[#486581]">
            Showing metrics for <strong>{bounds.label}</strong> — manage {overview.settings.site_name}{' '}
            mock tests, revenue, PDFs, videos, updates, and inquiries.
          </p>
        </div>
        <SyncYouTubeButton />
      </div>

      <AdminDateFilterBar
        range={bounds.range}
        fromDate={bounds.fromDate}
        toDate={bounds.toDate}
      />

      {/* Revenue, Payments, Refunds, Students & Live Tests */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <AdminRevenueLedgerCard
          totalRevenuePaise={overview.totalRevenuePaise}
          totalRefundPaise={overview.totalRefundPaise}
          startIso={bounds.startIso}
          endIso={bounds.endIso}
        />

        <div className="rounded-xl border border-[#BFE3D8] bg-[#EDF7F4] p-5">
          <p className="text-xs font-semibold text-[#095C47] uppercase">Successful Payments</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0B1F3A]">
            {overview.successfulPaymentsCount}
          </p>
          <p className="mt-1 text-xs text-[#095C47]">
            {overview.successfulPaymentsCount} × ₹10 = ₹
            {(overview.totalRevenuePaise / 100).toFixed(0)}
          </p>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-5">
          <p className="text-xs font-semibold text-rose-800 uppercase">Total Refunds</p>
          <p className="mt-2 text-3xl font-extrabold text-rose-950">
            ₹{(overview.totalRefundPaise / 100).toFixed(0)}
          </p>
          <p className="mt-1 text-xs text-rose-700">Refunded &amp; partial refunds</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-[#627D98] uppercase">Registered Students</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0B1F3A]">
            {overview.registeredStudentsCount}
          </p>
          <p className="mt-1 text-xs text-[#486581]">Google-authenticated student profiles</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-[#627D98] uppercase">Live Mock Tests</p>
          <p className="mt-2 text-3xl font-extrabold text-[#0D7A5F]">{overview.liveTestsCount}</p>
          <Link
            href="/mrshahidbabu/mock-tests"
            className="mt-1 inline-block text-xs font-semibold text-[#0D7A5F] hover:underline"
          >
            Open Mock Test Analytics →
          </Link>
        </div>
      </div>

      <AdminPaidStudentsCard startIso={bounds.startIso} endIso={bounds.endIso} />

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
