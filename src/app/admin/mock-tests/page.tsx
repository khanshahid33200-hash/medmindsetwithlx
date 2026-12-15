import { MtAdminManager } from '@/components/admin/mt/MtAdminManager';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminMockTestsPage() {
  await requireSuperAdmin();

  return <MtAdminManager />;
}
