import { redirect } from 'next/navigation';

export default async function LegacyMockExamRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/mock-tests/exam/${encodeURIComponent(slug)}`);
}
