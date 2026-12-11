import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/AdminShell';
import { getVerifiedSuperAdmin } from '@/lib/auth';
import { getWebsiteSettings } from '@/lib/data';
import { isSupabaseConfigured } from '@/lib/env';

export const metadata: Metadata = {
  title: 'Admin Panel',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabaseReady = isSupabaseConfigured();
  const admin = supabaseReady ? await getVerifiedSuperAdmin() : null;
  const settings = await getWebsiteSettings();

  // Login and Reset Password routes render cleanly without AdminShell when not signed in
  if (!admin) {
    return <>{children}</>;
  }

  return (
    <AdminShell
      adminName={admin.profile.full_name}
      adminEmail={admin.email}
      siteName={settings.site_name}
    >
      {children}
    </AdminShell>
  );
}
