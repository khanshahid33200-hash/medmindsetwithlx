import { unstable_cache } from 'next/cache';
import { createServiceSupabaseClient } from '@/lib/supabase/service';

export interface PublicMtTestCard {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  subject: string | null;
  description: string | null;
  duration_min: number;
  marks_correct: number;
  marks_negative: number;
  price_paise: number;
  question_count: number;
}

export const getPublishedMtTests = unstable_cache(
  async (): Promise<PublicMtTestCard[]> => {
    const db = createServiceSupabaseClient();
    if (!db) return [];

    const { data, error } = await db
      .from('mt_tests')
      .select(
        'id, slug, title, category, subject, description, duration_min, marks_correct, marks_negative, price_paise'
      )
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error || !data || data.length === 0) return [];

    const ids = data.map((t) => t.id as string);
    const { data: qRows } = await db.from('mt_questions').select('test_id').in('test_id', ids);
    const counts = new Map<string, number>();
    for (const r of qRows ?? []) {
      const tid = r.test_id as string;
      counts.set(tid, (counts.get(tid) ?? 0) + 1);
    }

    return data.map((t) => ({
      id: t.id as string,
      slug: t.slug as string,
      title: t.title as string,
      category: (t.category as string | null) ?? null,
      subject: (t.subject as string | null) ?? null,
      description: (t.description as string | null) ?? null,
      duration_min: Number(t.duration_min),
      marks_correct: Number(t.marks_correct),
      marks_negative: Number(t.marks_negative),
      price_paise: Number(t.price_paise),
      question_count: counts.get(t.id as string) ?? 0,
    }));
  },
  ['public-mt-tests'],
  { revalidate: 60 }
);
