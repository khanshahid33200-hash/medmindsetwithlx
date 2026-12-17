'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireSuperAdmin } from '@/lib/auth';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { revalidatePublicSite } from '@/lib/data';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  announcementSchema,
  categorySchema,
  pdfResourceSchema,
  slugify,
  testSeriesSchema,
  websiteSettingsSchema,
} from '@/lib/validation';
import { extractYouTubeVideoId, fetchYouTubeOEmbed } from '@/lib/youtube';
import type { ContactStatus } from '@/types/database';

export interface ActionResult {
  ok: boolean;
  message: string;
}

export async function signOutAdminAction(): Promise<void> {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  redirect('/mrshahidbabu/login');
}

export async function upsertWebsiteContentAction(
  pageKey: 'home' | 'about' | 'privacy_policy' | 'disclaimer',
  sectionKey: string,
  content: Record<string, unknown>
): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const { error } = await supabase.from('website_content').upsert(
    {
      page_key: pageKey,
      section_key: sectionKey,
      content,
      is_published: true,
      updated_by: admin.profile.id,
    },
    { onConflict: 'page_key,section_key' }
  );

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePublicSite([CACHE_TAGS.content]);
  revalidatePath('/mrshahidbabu', 'layout');
  return { ok: true, message: 'Content saved and published.' };
}

export async function saveWebsiteSettingsAction(
  input: Record<string, unknown>
): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const parsed = websiteSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || 'Invalid website settings.',
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const { error } = await supabase.from('website_settings').upsert(
    {
      singleton_key: 'default',
      ...parsed.data,
      logo_url: parsed.data.logo_url || null,
      favicon_url: parsed.data.favicon_url || null,
      contact_phone: parsed.data.contact_phone || null,
      contact_location: parsed.data.contact_location || null,
      youtube_channel_id: parsed.data.youtube_channel_id || null,
      updated_by: admin.profile.id,
    },
    { onConflict: 'singleton_key' }
  );

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePublicSite([CACHE_TAGS.settings]);
  revalidatePath('/mrshahidbabu', 'layout');
  return { ok: true, message: 'Website settings updated.' };
}

export async function savePdfResourceAction(input: Record<string, unknown>): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const parsed = pdfResourceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || 'Invalid PDF resource fields.',
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const payload = {
    title: parsed.data.title,
    description: parsed.data.description,
    category: parsed.data.category,
    drive_url: parsed.data.drive_url,
    cover_image_url: parsed.data.cover_image_url || null,
    display_order: parsed.data.display_order,
    is_published: parsed.data.is_published,
    created_by: admin.profile.id,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from('pdf_resources')
      .update(payload)
      .eq('id', parsed.data.id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { error } = await supabase.from('pdf_resources').insert(payload);
    if (error) return { ok: false, message: error.message };
  }

  revalidatePublicSite([CACHE_TAGS.pdfs]);
  revalidatePath('/mrshahidbabu/pdfs');
  revalidatePath('/mrshahidbabu');
  return { ok: true, message: 'PDF resource saved.' };
}

export async function deletePdfResourceAction(id: string): Promise<ActionResult> {
  await requireSuperAdmin();
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const { error } = await supabase.from('pdf_resources').delete().eq('id', id);
  if (error) return { ok: false, message: error.message };

  revalidatePublicSite([CACHE_TAGS.pdfs]);
  revalidatePath('/mrshahidbabu/pdfs');
  revalidatePath('/mrshahidbabu');
  return { ok: true, message: 'PDF resource deleted.' };
}

export async function saveTestSeriesAction(input: Record<string, unknown>): Promise<ActionResult> {
  await requireSuperAdmin();
  const parsed = testSeriesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || 'Invalid test series fields.',
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const baseSlug = slugify(parsed.data.slug || parsed.data.title) || 'test-series';
  const slug = parsed.data.id ? baseSlug : `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

  const payload = {
    title: parsed.data.title,
    slug,
    description: parsed.data.description,
    category: parsed.data.category,
    tests_count_label: parsed.data.tests_count_label || null,
    access_info: parsed.data.access_info,
    external_url: parsed.data.external_url || null,
    status: parsed.data.status,
    is_visible: parsed.data.is_visible,
    display_order: parsed.data.display_order,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from('test_series')
      .update(payload)
      .eq('id', parsed.data.id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { error } = await supabase.from('test_series').insert(payload);
    if (error) return { ok: false, message: error.message };
  }

  revalidatePublicSite([CACHE_TAGS.testSeries]);
  revalidatePath('/mrshahidbabu/test-series');
  revalidatePath('/mrshahidbabu');
  return { ok: true, message: 'Test series card saved.' };
}

export async function deleteTestSeriesAction(id: string): Promise<ActionResult> {
  await requireSuperAdmin();
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const { error } = await supabase.from('test_series').delete().eq('id', id);
  if (error) return { ok: false, message: error.message };

  revalidatePublicSite([CACHE_TAGS.testSeries]);
  revalidatePath('/mrshahidbabu/test-series');
  revalidatePath('/mrshahidbabu');
  return { ok: true, message: 'Test series card deleted.' };
}

export async function saveCategoryAction(input: Record<string, unknown>): Promise<ActionResult> {
  await requireSuperAdmin();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message || 'Invalid category data.' };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const slug = slugify(parsed.data.slug || parsed.data.name);
  if (!slug) return { ok: false, message: 'Category slug cannot be empty.' };

  const payload = {
    name: parsed.data.name,
    slug,
    short_label: parsed.data.short_label || null,
    description: parsed.data.description,
    target_audience: parsed.data.target_audience || null,
    display_order: parsed.data.display_order,
    is_enabled: parsed.data.is_enabled,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from('educational_categories')
      .update(payload)
      .eq('id', parsed.data.id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { error } = await supabase.from('educational_categories').insert(payload);
    if (error) return { ok: false, message: error.message };
  }

  revalidatePublicSite([CACHE_TAGS.categories]);
  revalidatePath('/mrshahidbabu/categories');
  return { ok: true, message: 'Category saved successfully.' };
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  await requireSuperAdmin();
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const { error } = await supabase.from('educational_categories').delete().eq('id', id);
  if (error) return { ok: false, message: error.message };

  revalidatePublicSite([CACHE_TAGS.categories, CACHE_TAGS.videos]);
  revalidatePath('/mrshahidbabu/categories');
  return { ok: true, message: 'Category deleted.' };
}

export async function saveAnnouncementAction(input: Record<string, unknown>): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || 'Invalid announcement fields.',
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const baseSlug = slugify(parsed.data.slug || parsed.data.title) || 'announcement';
  const slug = parsed.data.id ? baseSlug : `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

  const nowIso = new Date().toISOString();
  const publishedAt =
    parsed.data.status === 'published'
      ? parsed.data.published_at || nowIso
      : parsed.data.status === 'scheduled'
        ? parsed.data.scheduled_for || null
        : parsed.data.published_at || null;

  const payload = {
    title: parsed.data.title,
    slug,
    summary: parsed.data.summary,
    body: parsed.data.body,
    category_tag: parsed.data.category_tag,
    external_url: parsed.data.external_url || null,
    image_url: parsed.data.image_url || null,
    status: parsed.data.status,
    is_pinned: parsed.data.is_pinned,
    published_at: publishedAt,
    scheduled_for: parsed.data.scheduled_for || null,
    expires_at: parsed.data.expires_at || null,
    created_by: admin.profile.id,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from('announcements')
      .update(payload)
      .eq('id', parsed.data.id);
    if (error) return { ok: false, message: error.message };
  } else {
    const { error } = await supabase.from('announcements').insert(payload);
    if (error) return { ok: false, message: error.message };
  }

  revalidatePublicSite([CACHE_TAGS.announcements]);
  revalidatePath('/mrshahidbabu/announcements');
  return { ok: true, message: 'Announcement saved.' };
}

export async function deleteAnnouncementAction(id: string): Promise<ActionResult> {
  await requireSuperAdmin();
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const { error } = await supabase.from('announcements').delete().eq('id', id);
  if (error) return { ok: false, message: error.message };

  revalidatePublicSite([CACHE_TAGS.announcements]);
  revalidatePath('/mrshahidbabu/announcements');
  return { ok: true, message: 'Announcement deleted.' };
}

export async function addManualVideoAction(input: {
  urlOrId: string;
  title?: string;
  category_id?: string | null;
  is_community_awareness: boolean;
  is_featured?: boolean;
}): Promise<ActionResult> {
  await requireSuperAdmin();
  const videoId = extractYouTubeVideoId(input.urlOrId);
  if (!videoId) {
    return {
      ok: false,
      message: 'Please enter a valid YouTube video URL or 11-character video ID.',
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const meta = await fetchYouTubeOEmbed(videoId);
  const finalTitle = input.title?.trim() || meta.title;
  const nowIso = new Date().toISOString();

  const { error } = await supabase.from('youtube_videos').upsert(
    {
      youtube_video_id: videoId,
      title: finalTitle,
      description: '',
      thumbnail_url: meta.thumbnailUrl,
      watch_url: `https://www.youtube.com/watch?v=${videoId}`,
      category_id: input.category_id || null,
      published_at: nowIso,
      is_featured: Boolean(input.is_featured),
      is_visible: true,
      show_on_homepage: true,
      is_community_awareness: input.is_community_awareness,
      sync_source: 'manual',
      last_synced_at: nowIso,
    },
    { onConflict: 'youtube_video_id' }
  );

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePublicSite([CACHE_TAGS.videos]);
  revalidatePath('/mrshahidbabu/videos');
  return { ok: true, message: `Video "${finalTitle}" added.` };
}

export async function updateVideoAdminMetaAction(
  id: string,
  updates: {
    is_featured?: boolean;
    is_visible?: boolean;
    show_on_homepage?: boolean;
    is_community_awareness?: boolean;
    category_id?: string | null;
  }
): Promise<ActionResult> {
  await requireSuperAdmin();
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const { error } = await supabase.from('youtube_videos').update(updates).eq('id', id);
  if (error) return { ok: false, message: error.message };

  revalidatePublicSite([CACHE_TAGS.videos]);
  revalidatePath('/mrshahidbabu/videos');
  return { ok: true, message: 'Video updated.' };
}

export async function updateContactStatusAction(
  id: string,
  status: ContactStatus
): Promise<ActionResult> {
  await requireSuperAdmin();
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const { error } = await supabase.from('contact_messages').update({ status }).eq('id', id);
  if (error) return { ok: false, message: error.message };

  revalidatePath('/mrshahidbabu/contact');
  revalidatePath('/mrshahidbabu');
  return { ok: true, message: `Message marked as ${status}.` };
}

export async function deleteContactMessageAction(id: string): Promise<ActionResult> {
  await requireSuperAdmin();
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, message: 'Supabase is not configured.' };

  const { error } = await supabase.from('contact_messages').delete().eq('id', id);
  if (error) return { ok: false, message: error.message };

  revalidatePath('/mrshahidbabu/contact');
  revalidatePath('/mrshahidbabu');
  return { ok: true, message: 'Message deleted.' };
}
