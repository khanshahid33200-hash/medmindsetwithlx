import { CategoriesManager } from '@/components/admin/CategoriesManager';
import { getAdminCategories } from '@/lib/admin-data';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  await requireSuperAdmin();
  const categories = await getAdminCategories();

  return <CategoriesManager initialCategories={categories} />;
}
