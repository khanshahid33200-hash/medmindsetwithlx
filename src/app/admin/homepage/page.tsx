import { HomepageEditor } from '@/components/admin/HomepageEditor';
import { getAdminHomepageContent } from '@/lib/admin-data';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminHomepagePage() {
  await requireSuperAdmin();
  const data = await getAdminHomepageContent();

  return (
    <HomepageEditor
      initialHero={data.hero}
      initialWhyChooseUs={data.whyChooseUs}
      initialCommunity={data.community}
    />
  );
}
