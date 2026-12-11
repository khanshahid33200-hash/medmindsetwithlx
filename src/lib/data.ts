import { cache } from 'react';
import { unstable_cache, revalidatePath, revalidateTag } from 'next/cache';
import { createPublicSupabaseClient } from '@/lib/supabase/public';
import { CACHE_TAGS } from '@/lib/cache-tags';
import {
  DEFAULT_ABOUT_INTRO,
  DEFAULT_ABOUT_MISSION,
  DEFAULT_ABOUT_VISION,
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_CATEGORIES,
  DEFAULT_COMMUNITY,
  DEFAULT_COMMUNITY_AWARENESS_VIDEOS,
  DEFAULT_DISCLAIMER,
  DEFAULT_FOUNDER,
  DEFAULT_HERO,
  DEFAULT_PDF_RESOURCES,
  DEFAULT_PRIVACY_POLICY,
  DEFAULT_SETTINGS,
  DEFAULT_TEST_SERIES,
  DEFAULT_VIDEOS,
  DEFAULT_WHAT_WE_TEACH,
  DEFAULT_WHY_CHOOSE_US,
} from '@/lib/defaults';
import type {
  AboutIntroContent,
  AboutPageData,
  Announcement,
  CommunityContent,
  EducationalCategory,
  FounderContent,
  HeroContent,
  HomePageData,
  LegalDocumentContent,
  PdfResource,
  SimpleSectionContent,
  TestSeriesItem,
  WebsiteSettings,
  WhatWeTeachContent,
  WhyChooseUsContent,
  YouTubeVideo,
} from '@/types/database';

export function revalidatePublicSite(tags?: string[]) {
  const targetTags = tags && tags.length > 0 ? tags : Object.values(CACHE_TAGS);
  for (const tag of targetTags) {
    revalidateTag(tag, 'max');
  }
  revalidatePath('/');
  revalidatePath('/about');
  revalidatePath('/pdfs');
  revalidatePath('/videos');
  revalidatePath('/updates');
  revalidatePath('/mock-tests');
  revalidatePath('/login');
  revalidatePath('/contact');
  revalidatePath('/privacy-policy');
  revalidatePath('/disclaimer');
  revalidatePath('/sitemap.xml');
}

const getCachedWebsiteSettings = unstable_cache(
  async (): Promise<WebsiteSettings> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return DEFAULT_SETTINGS;

    const { data, error } = await supabase
      .from('website_settings')
      .select(
        'id, site_name, tagline, logo_url, favicon_url, seo_title, seo_description, contact_email, contact_phone, contact_location, whatsapp_url, instagram_url, youtube_url, youtube_channel_handle, youtube_channel_id, footer_about, footer_copyright, last_youtube_sync_at, youtube_sync_status, youtube_sync_error, updated_at'
      )
      .eq('singleton_key', 'default')
      .maybeSingle();

    if (error || !data) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(data as Partial<WebsiteSettings>) };
  },
  ['public-website-settings'],
  { revalidate: 3600, tags: [CACHE_TAGS.settings] }
);

export const getWebsiteSettings = cache(getCachedWebsiteSettings);

const getCachedPageContentSections = unstable_cache(
  async (
    pageKey: 'home' | 'about' | 'privacy_policy' | 'disclaimer'
  ): Promise<Record<string, unknown>> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return {};

    const { data, error } = await supabase
      .from('website_content')
      .select('section_key, content')
      .eq('page_key', pageKey)
      .eq('is_published', true);

    if (error || !data) return {};

    const map: Record<string, unknown> = {};
    for (const row of data) {
      map[row.section_key] = row.content;
    }
    return map;
  },
  ['public-page-content'],
  { revalidate: 3600, tags: [CACHE_TAGS.content] }
);

export const getPageContentSections = cache(getCachedPageContentSections);

const getCachedEnabledCategories = unstable_cache(
  async (): Promise<EducationalCategory[]> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return DEFAULT_CATEGORIES;

    const { data, error } = await supabase
      .from('educational_categories')
      .select('id, name, slug, short_label, description, target_audience, display_order, is_enabled')
      .eq('is_enabled', true)
      .order('display_order', { ascending: true });

    if (error || !data || data.length === 0) return DEFAULT_CATEGORIES;
    return data as EducationalCategory[];
  },
  ['public-enabled-categories'],
  { revalidate: 3600, tags: [CACHE_TAGS.categories] }
);

export const getEnabledCategories = cache(getCachedEnabledCategories);

const getCachedActiveAnnouncements = unstable_cache(
  async (): Promise<Announcement[]> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return DEFAULT_ANNOUNCEMENTS;

    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from('announcements')
      .select(
        'id, title, slug, summary, body, category_tag, external_url, image_url, status, is_pinned, published_at, scheduled_for, expires_at, created_at, updated_at'
      )
      .or(`status.eq.published,and(status.eq.scheduled,scheduled_for.lte.${nowIso})`)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (error || !data) return DEFAULT_ANNOUNCEMENTS;
    return data as Announcement[];
  },
  ['public-active-announcements'],
  { revalidate: 900, tags: [CACHE_TAGS.announcements] }
);

export const getActiveAnnouncements = cache(getCachedActiveAnnouncements);

const VIDEO_PUBLIC_COLUMNS =
  'id, youtube_video_id, title, description, thumbnail_url, watch_url, channel_id, category_id, published_at, is_featured, is_visible, show_on_homepage, is_community_awareness, sync_source, last_synced_at';

const VIDEO_PUBLIC_COLUMNS_BASE =
  'id, youtube_video_id, title, description, thumbnail_url, watch_url, channel_id, category_id, published_at, is_featured, is_visible, show_on_homepage, sync_source, last_synced_at';

async function queryVisibleVideos(): Promise<YouTubeVideo[]> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return DEFAULT_VIDEOS;

  const { data, error } = await supabase
    .from('youtube_videos')
    .select(VIDEO_PUBLIC_COLUMNS)
    .eq('is_visible', true)
    .order('published_at', { ascending: false });

  if (!error && data) {
    return data as YouTubeVideo[];
  }

  // Fallback if 004_community_awareness_videos.sql has not been applied yet
  const fallback = await supabase
    .from('youtube_videos')
    .select(VIDEO_PUBLIC_COLUMNS_BASE)
    .eq('is_visible', true)
    .order('published_at', { ascending: false });

  if (fallback.error || !fallback.data) return DEFAULT_VIDEOS;
  return fallback.data as YouTubeVideo[];
}

const getCachedVisibleVideos = unstable_cache(
  queryVisibleVideos,
  ['public-visible-videos'],
  { revalidate: 1800, tags: [CACHE_TAGS.videos] }
);

export async function getFreshVisibleVideos(): Promise<YouTubeVideo[]> {
  return queryVisibleVideos();
}

export async function getVisibleVideos(forceFresh = false): Promise<YouTubeVideo[]> {
  if (forceFresh) {
    return getFreshVisibleVideos();
  }
  const cached = await getCachedVisibleVideos();
  if (cached.length === 0) {
    // Avoid serving a stale empty array after initial YouTube sync
    return getFreshVisibleVideos();
  }
  return cached;
}

const getCachedPublishedPdfResources = unstable_cache(
  async (): Promise<PdfResource[]> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return DEFAULT_PDF_RESOURCES;

    const { data, error } = await supabase
      .from('pdf_resources')
      .select(
        'id, title, description, category, drive_url, cover_image_url, display_order, is_published, created_at, updated_at'
      )
      .eq('is_published', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error || !data) return DEFAULT_PDF_RESOURCES;
    return data as PdfResource[];
  },
  ['public-pdf-resources'],
  { revalidate: 3600, tags: [CACHE_TAGS.pdfs] }
);

export const getPublishedPdfResources = cache(getCachedPublishedPdfResources);

const getCachedVisibleTestSeries = unstable_cache(
  async (): Promise<TestSeriesItem[]> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return DEFAULT_TEST_SERIES;

    const { data, error } = await supabase
      .from('test_series')
      .select(
        'id, title, slug, description, category, tests_count_label, access_info, external_url, status, is_visible, display_order, created_at, updated_at'
      )
      .eq('is_visible', true)
      .neq('status', 'hidden')
      .order('display_order', { ascending: true });

    if (error || !data || data.length === 0) return DEFAULT_TEST_SERIES;
    return data as TestSeriesItem[];
  },
  ['public-test-series'],
  { revalidate: 3600, tags: [CACHE_TAGS.testSeries] }
);

export const getVisibleTestSeries = cache(getCachedVisibleTestSeries);

function mergeSection<T extends object>(fallback: T, raw: unknown): T {
  if (!raw || typeof raw !== 'object') return fallback;
  return { ...fallback, ...(raw as Partial<T>) };
}

export async function getHomePageData(forceFreshVideos = false): Promise<HomePageData> {
  const [settings, sections, categories, announcements, videos, testSeries] =
    await Promise.all([
      getWebsiteSettings(),
      getPageContentSections('home'),
      getEnabledCategories(),
      getActiveAnnouncements(),
      getVisibleVideos(forceFreshVideos),
      getVisibleTestSeries(),
    ]);

  const hero = mergeSection<HeroContent>(DEFAULT_HERO, sections.hero);
  const whyChooseUs = mergeSection<WhyChooseUsContent>(
    DEFAULT_WHY_CHOOSE_US,
    sections.why_choose_us
  );
  const community = mergeSection<CommunityContent>(DEFAULT_COMMUNITY, sections.community);

  const homepageVideos = videos.filter((v) => v.show_on_homepage !== false);
  const dbCommunityVideos = videos.filter((v) => v.is_community_awareness === true);
  const communityAwarenessVideos =
    dbCommunityVideos.length > 0 ? dbCommunityVideos : DEFAULT_COMMUNITY_AWARENESS_VIDEOS;
  const featuredVideos = homepageVideos.filter((v) => v.is_featured).slice(0, 3);
  const latestVideos = homepageVideos
    .filter((v) => !v.is_community_awareness)
    .slice(0, 6);

  return {
    settings,
    hero,
    whyChooseUs,
    community,
    categories,
    latestVideos,
    featuredVideos,
    communityAwarenessVideos,
    testSeries: testSeries.slice(0, 8),
    announcements: announcements.slice(0, 3),
  };
}

export async function getAboutPageData(): Promise<AboutPageData> {
  const [settings, sections] = await Promise.all([
    getWebsiteSettings(),
    getPageContentSections('about'),
  ]);

  return {
    settings,
    intro: mergeSection<AboutIntroContent>(DEFAULT_ABOUT_INTRO, sections.intro),
    founder: mergeSection<FounderContent>(DEFAULT_FOUNDER, sections.founder),
    whatWeTeach: mergeSection<WhatWeTeachContent>(
      DEFAULT_WHAT_WE_TEACH,
      sections.what_we_teach
    ),
    mission: mergeSection<SimpleSectionContent>(DEFAULT_ABOUT_MISSION, sections.mission),
    vision: mergeSection<SimpleSectionContent>(DEFAULT_ABOUT_VISION, sections.vision),
  };
}

export async function getLegalPageData(
  pageKey: 'privacy_policy' | 'disclaimer'
): Promise<{ settings: WebsiteSettings; document: LegalDocumentContent }> {
  const [settings, sections] = await Promise.all([
    getWebsiteSettings(),
    getPageContentSections(pageKey),
  ]);

  const fallback =
    pageKey === 'privacy_policy' ? DEFAULT_PRIVACY_POLICY : DEFAULT_DISCLAIMER;

  return {
    settings,
    document: mergeSection<LegalDocumentContent>(fallback, sections.document),
  };
}
