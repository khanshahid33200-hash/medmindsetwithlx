import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { MtStudentDashboard } from '@/components/mt/MtStudentDashboard';
import { getPublishedPdfResources } from '@/lib/data';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Student Dashboard | MED MINDSET WITH LX',
  description:
    'Independent student portal for MED MINDSET WITH LX mock tests, study materials, payment history, and rankings.',
};

export default async function StandaloneStudentDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string }>;
}) {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      redirect('/login?next=/dashboard');
    }
  }

  const [{ order_id }, pdfResources] = await Promise.all([
    searchParams,
    getPublishedPdfResources(),
  ]);

  return <MtStudentDashboard pdfResources={pdfResources} initialOrderId={order_id || ''} />;
}
