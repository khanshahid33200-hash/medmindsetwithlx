import {
  DEFAULT_ABOUT_INTRO,
  DEFAULT_ABOUT_MISSION,
  DEFAULT_ABOUT_VISION,
  DEFAULT_COMMUNITY,
  DEFAULT_DISCLAIMER,
  DEFAULT_FOUNDER,
  DEFAULT_HERO,
  DEFAULT_PRIVACY_POLICY,
  DEFAULT_SETTINGS,
  DEFAULT_WHAT_WE_TEACH,
  DEFAULT_WHY_CHOOSE_US,
} from '@/lib/defaults';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createServiceSupabaseClient } from '@/lib/supabase/service';
import type {
  AboutIntroContent,
  Announcement,
  CommunityContent,
  ContactMessage,
  EducationalCategory,
  FounderContent,
  HeroContent,
  LegalDocumentContent,
  PdfResource,
  SimpleSectionContent,
  TestSeriesItem,
  WebsiteSettings,
  WhatWeTeachContent,
  WhyChooseUsContent,
  YouTubeVideo,
} from '@/types/database';

function merge<T extends object>(fallback: T, raw: unknown): T {
  if (!raw || typeof raw !== 'object') return fallback;
  return { ...fallback, ...(raw as Partial<T>) };
}

export interface AdminDateFilter {
  startIso?: string | null;
  endIso?: string | null;
}

export async function getAdminDashboardOverview(dateFilter?: AdminDateFilter) {
  const supabase = await createServerSupabaseClient();
  const serviceDb = createServiceSupabaseClient();
  if (!supabase) {
    return {
      settings: DEFAULT_SETTINGS,
      visibleVideosCount: 0,
      totalVideosCount: 0,
      publishedPdfsCount: 0,
      totalPdfsCount: 0,
      publishedAnnouncementsCount: 0,
      totalAnnouncementsCount: 0,
      visibleTestSeriesCount: 0,
      unreadMessagesCount: 0,
      recentMessages: [] as ContactMessage[],
      totalRevenuePaise: 0,
      totalRefundPaise: 0,
      successfulPaymentsCount: 0,
      registeredStudentsCount: 0,
      liveTestsCount: 0,
    };
  }

  const startIso = dateFilter?.startIso || null;
  const endIso = dateFilter?.endIso || null;

  let studentsQuery = serviceDb
    ? serviceDb.from('mt_student_profiles').select('student_id', { count: 'exact', head: true })
    : null;
  if (studentsQuery && startIso) studentsQuery = studentsQuery.gte('created_at', startIso);
  if (studentsQuery && endIso) studentsQuery = studentsQuery.lte('created_at', endIso);

  let ordersQuery = serviceDb
    ? serviceDb
        .from('mt_orders')
        .select('id, test_id, student_id, amount_paise, refund_amount_paise, status, created_at')
        .in('status', ['paid', 'refunded', 'partially_refunded'])
    : null;
  if (ordersQuery && startIso) ordersQuery = ordersQuery.gte('created_at', startIso);
  if (ordersQuery && endIso) ordersQuery = ordersQuery.lte('created_at', endIso);

  let verifiedQuery = serviceDb
    ? serviceDb
        .from('mt_verified_payments')
        .select('id, student_id, customer_email, amount_paise, status, created_at')
        .in('status', ['paid', 'refunded'])
    : null;
  if (verifiedQuery && startIso) verifiedQuery = verifiedQuery.gte('created_at', startIso);
  if (verifiedQuery && endIso) verifiedQuery = verifiedQuery.lte('created_at', endIso);

  let unreadMsgQuery = supabase
    .from('contact_messages')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'unread');
  if (startIso) unreadMsgQuery = unreadMsgQuery.gte('created_at', startIso);
  if (endIso) unreadMsgQuery = unreadMsgQuery.lte('created_at', endIso);

  const [
    settingsRes,
    videosVisibleRes,
    videosTotalRes,
    pdfsPublishedRes,
    pdfsTotalRes,
    annPublishedRes,
    annTotalRes,
    testSeriesRes,
    unreadMsgRes,
    recentMsgRes,
    studentsCountRes,
    liveTestsCountRes,
    ordersRes,
    verifiedPaymentsRes,
  ] = await Promise.all([
    supabase.from('website_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
    supabase.from('youtube_videos').select('id', { count: 'exact', head: true }).eq('is_visible', true),
    supabase.from('youtube_videos').select('id', { count: 'exact', head: true }),
    supabase.from('pdf_resources').select('id', { count: 'exact', head: true }).eq('is_published', true),
    supabase.from('pdf_resources').select('id', { count: 'exact', head: true }),
    supabase.from('announcements').select('id', { count: 'exact', head: true }).eq('status', 'published'),
    supabase.from('announcements').select('id', { count: 'exact', head: true }),
    supabase.from('test_series').select('id', { count: 'exact', head: true }).eq('is_visible', true),
    unreadMsgQuery,
    supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5),
    studentsQuery ?? Promise.resolve({ count: 0 }),
    serviceDb
      ? serviceDb
          .from('mt_tests')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'published')
      : Promise.resolve({ count: 0 }),
    ordersQuery ?? Promise.resolve({ data: [] }),
    verifiedQuery ?? Promise.resolve({ data: [] }),
  ]);

  const paidKeys = new Set<string>();
  const refundKeys = new Set<string>();
  const fixedAmt = 1000;
  for (const o of (ordersRes.data ?? []) as Array<{
    id?: string | null;
    test_id?: string | null;
    student_id?: string | null;
    status?: string | null;
  }>) {
    const key = `${o.test_id || 'test'}:${o.student_id || o.id || ''}`;
    if (o.status === 'paid') {
      paidKeys.add(key);
    } else if (o.status === 'refunded') {
      refundKeys.add(key);
    }
  }
  for (const vp of (verifiedPaymentsRes.data ?? []) as Array<{
    id?: string | null;
    student_id?: string | null;
    customer_email?: string | null;
    status?: string | null;
  }>) {
    const key = `vp:${vp.student_id || vp.customer_email || vp.id || ''}`;
    if (vp.status === 'paid') {
      paidKeys.add(key);
    } else if (vp.status === 'refunded') {
      refundKeys.add(key);
    }
  }
  const successfulPaymentsCount = paidKeys.size;
  const totalRevenuePaise = successfulPaymentsCount * fixedAmt;
  const totalRefundPaise = refundKeys.size * fixedAmt;

  return {
    settings: { ...DEFAULT_SETTINGS, ...(settingsRes.data as Partial<WebsiteSettings> | null) },
    visibleVideosCount: videosVisibleRes.count ?? 0,
    totalVideosCount: videosTotalRes.count ?? 0,
    publishedPdfsCount: pdfsPublishedRes.count ?? 0,
    totalPdfsCount: pdfsTotalRes.count ?? 0,
    publishedAnnouncementsCount: annPublishedRes.count ?? 0,
    totalAnnouncementsCount: annTotalRes.count ?? 0,
    visibleTestSeriesCount: testSeriesRes.count ?? 0,
    unreadMessagesCount: unreadMsgRes.count ?? 0,
    recentMessages: (recentMsgRes.data ?? []) as ContactMessage[],
    totalRevenuePaise,
    totalRefundPaise,
    successfulPaymentsCount,
    registeredStudentsCount: studentsCountRes.count ?? 0,
    liveTestsCount: liveTestsCountRes.count ?? 0,
  };
}

export async function getAdminContentMap(
  pageKey: 'home' | 'about' | 'privacy_policy' | 'disclaimer'
): Promise<Record<string, unknown>> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return {};

  const { data } = await supabase
    .from('website_content')
    .select('section_key, content')
    .eq('page_key', pageKey);

  const map: Record<string, unknown> = {};
  for (const row of data ?? []) {
    map[row.section_key] = row.content;
  }
  return map;
}

export async function getAdminHomepageContent() {
  const map = await getAdminContentMap('home');
  return {
    hero: merge<HeroContent>(DEFAULT_HERO, map.hero),
    whyChooseUs: merge<WhyChooseUsContent>(DEFAULT_WHY_CHOOSE_US, map.why_choose_us),
    community: merge<CommunityContent>(DEFAULT_COMMUNITY, map.community),
  };
}

export async function getAdminAboutAndLegalContent() {
  const [aboutMap, privacyMap, disclaimerMap] = await Promise.all([
    getAdminContentMap('about'),
    getAdminContentMap('privacy_policy'),
    getAdminContentMap('disclaimer'),
  ]);

  return {
    intro: merge<AboutIntroContent>(DEFAULT_ABOUT_INTRO, aboutMap.intro),
    founder: merge<FounderContent>(DEFAULT_FOUNDER, aboutMap.founder),
    whatWeTeach: merge<WhatWeTeachContent>(DEFAULT_WHAT_WE_TEACH, aboutMap.what_we_teach),
    mission: merge<SimpleSectionContent>(DEFAULT_ABOUT_MISSION, aboutMap.mission),
    vision: merge<SimpleSectionContent>(DEFAULT_ABOUT_VISION, aboutMap.vision),
    privacyPolicy: merge<LegalDocumentContent>(DEFAULT_PRIVACY_POLICY, privacyMap.document),
    disclaimer: merge<LegalDocumentContent>(DEFAULT_DISCLAIMER, disclaimerMap.document),
  };
}

export async function getAdminVideosData() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      settings: DEFAULT_SETTINGS,
      videos: [] as YouTubeVideo[],
      categories: [] as EducationalCategory[],
    };
  }

  const [settingsRes, videosRes, catsRes] = await Promise.all([
    supabase.from('website_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
    supabase.from('youtube_videos').select('*').order('published_at', { ascending: false }),
    supabase.from('educational_categories').select('*').order('display_order', { ascending: true }),
  ]);

  return {
    settings: { ...DEFAULT_SETTINGS, ...(settingsRes.data as Partial<WebsiteSettings> | null) },
    videos: (videosRes.data ?? []) as YouTubeVideo[],
    categories: (catsRes.data ?? []) as EducationalCategory[],
  };
}

export async function getAdminPdfResources(): Promise<PdfResource[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from('pdf_resources')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  return (data ?? []) as PdfResource[];
}

export async function getAdminTestSeries(): Promise<TestSeriesItem[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from('test_series')
    .select('*')
    .order('display_order', { ascending: true });

  return (data ?? []) as TestSeriesItem[];
}

export async function getAdminAnnouncements(): Promise<Announcement[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from('announcements')
    .select('*')
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false });

  return (data ?? []) as Announcement[];
}

export async function getAdminCategories(): Promise<EducationalCategory[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from('educational_categories')
    .select('*')
    .order('display_order', { ascending: true });

  return (data ?? []) as EducationalCategory[];
}

export async function getAdminContactMessages(): Promise<ContactMessage[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });

  return (data ?? []) as ContactMessage[];
}

export async function getAdminSettings(): Promise<WebsiteSettings> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return DEFAULT_SETTINGS;

  const { data } = await supabase
    .from('website_settings')
    .select('*')
    .eq('singleton_key', 'default')
    .maybeSingle();

  return { ...DEFAULT_SETTINGS, ...(data as Partial<WebsiteSettings> | null) };
}
