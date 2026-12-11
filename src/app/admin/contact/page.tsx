import { ContactManager } from '@/components/admin/ContactManager';
import { getAdminContactMessages } from '@/lib/admin-data';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminContactPage() {
  await requireSuperAdmin();
  const messages = await getAdminContactMessages();

  return <ContactManager initialMessages={messages} />;
}
