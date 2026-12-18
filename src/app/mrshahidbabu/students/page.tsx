import { MtStudentsManager } from '@/components/admin/mt/MtStudentsManager';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminStudentsPage() {
  await requireSuperAdmin();
  return <MtStudentsManager />;
}
