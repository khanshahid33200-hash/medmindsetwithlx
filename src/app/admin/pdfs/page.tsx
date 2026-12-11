import { PdfResourcesManager } from '@/components/admin/PdfResourcesManager';
import { getAdminPdfResources } from '@/lib/admin-data';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminPdfsPage() {
  await requireSuperAdmin();
  const resources = await getAdminPdfResources();

  return <PdfResourcesManager initialResources={resources} />;
}
