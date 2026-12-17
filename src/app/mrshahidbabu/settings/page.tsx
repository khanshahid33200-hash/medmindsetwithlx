import { SettingsEditor } from '@/components/admin/SettingsEditor';
import { getAdminSettings } from '@/lib/admin-data';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireSuperAdmin();
  const settings = await getAdminSettings();

  return <SettingsEditor initialSettings={settings} />;
}
