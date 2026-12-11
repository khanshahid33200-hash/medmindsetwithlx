import { AnnouncementsManager } from '@/components/admin/AnnouncementsManager';
import { getAdminAnnouncements } from '@/lib/admin-data';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminAnnouncementsPage() {
  await requireSuperAdmin();
  const announcements = await getAdminAnnouncements();

  return <AnnouncementsManager initialAnnouncements={announcements} />;
}
