import { MockExamAdminPanel } from '@/components/admin/MockExamAdminPanel';
import { TestSeriesManager } from '@/components/admin/TestSeriesManager';
import { getAdminTestSeries } from '@/lib/admin-data';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminTestSeriesPage() {
  await requireSuperAdmin();
  const series = await getAdminTestSeries();

  return (
    <>
      <MockExamAdminPanel slug="gims-mock-1" />
      <TestSeriesManager initialSeries={series} />
    </>
  );
}
