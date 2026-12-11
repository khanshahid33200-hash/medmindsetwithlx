import { VideosManager } from '@/components/admin/VideosManager';
import { getAdminVideosData } from '@/lib/admin-data';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminVideosPage() {
  await requireSuperAdmin();
  const { settings, videos, categories } = await getAdminVideosData();

  return (
    <VideosManager
      initialVideos={videos}
      categories={categories}
      settings={settings}
    />
  );
}
