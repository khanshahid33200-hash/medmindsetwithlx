import { createServiceSupabaseClient } from '@/lib/supabase/service';
import { revalidatePublicSite } from '@/lib/data';
import { CACHE_TAGS } from '@/lib/cache-tags';

export interface ParsedYouTubeVideo {
  youtube_video_id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  watch_url: string;
  channel_id: string;
  published_at: string;
  sync_source: 'rss' | 'api';
  raw_metadata: Record<string, unknown>;
}

export interface YouTubeSyncResult {
  ok: boolean;
  source: 'rss' | 'api' | 'none';
  channelId: string | null;
  fetchedCount: number;
  insertedCount: number;
  updatedCount: number;
  error?: string;
}

const DEFAULT_HANDLE = '@med_mindsetwithlx';
const AUTO_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours max cadence for passive check
let lastAutoSyncAttemptAt = 0;

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const escaped = tagName.replace(/[:]/g, '\\:');
  const match = block.match(new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)<\\/${escaped}>`, 'i'));
  return match ? decodeXmlEntities(match[1]) : '';
}

export function extractYouTubeVideoId(urlOrId: string): string | null {
  const trimmed = urlOrId.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      const idx = parts.findIndex((p) => p === 'shorts' || p === 'embed' || p === 'live');
      if (idx !== -1 && parts[idx + 1] && /^[A-Za-z0-9_-]{11}$/.test(parts[idx + 1])) {
        return parts[idx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function fetchYouTubeOEmbed(
  videoId: string
): Promise<{ title: string; thumbnailUrl: string }> {
  const fallbackThumb = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      )}&format=json`,
      { signal: AbortSignal.timeout(6000), cache: 'no-store' }
    );
    if (res.ok) {
      const data = (await res.json()) as { title?: string; thumbnail_url?: string };
      return {
        title: data.title?.trim() || `YouTube Video (${videoId})`,
        thumbnailUrl: data.thumbnail_url || fallbackThumb,
      };
    }
  } catch {
    // Use fallback below
  }
  return { title: `YouTube Video (${videoId})`, thumbnailUrl: fallbackThumb };
}

export function parseYouTubeRssXml(xml: string, fallbackChannelId: string): ParsedYouTubeVideo[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) ?? [];
  const videos: ParsedYouTubeVideo[] = [];

  for (const entry of entries) {
    const videoId = extractTag(entry, 'yt:videoId');
    if (!videoId) continue;

    const channelId = extractTag(entry, 'yt:channelId') || fallbackChannelId;
    const title = extractTag(entry, 'title') || 'Untitled Video';
    const description = extractTag(entry, 'media:description');
    const publishedRaw = extractTag(entry, 'published') || extractTag(entry, 'updated');
    const publishedAt = publishedRaw
      ? new Date(publishedRaw).toISOString()
      : new Date().toISOString();

    const thumbMatch = entry.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i);
    const thumbnailUrl = thumbMatch
      ? decodeXmlEntities(thumbMatch[1])
      : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    const linkMatch = entry.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["']/i);
    const watchUrl = linkMatch
      ? decodeXmlEntities(linkMatch[1])
      : `https://www.youtube.com/watch?v=${videoId}`;

    videos.push({
      youtube_video_id: videoId,
      title,
      description,
      thumbnail_url: thumbnailUrl,
      watch_url: watchUrl,
      channel_id: channelId,
      published_at: publishedAt,
      sync_source: 'rss',
      raw_metadata: {
        provider: 'youtube-rss',
        publishedRaw,
      },
    });
  }

  return videos;
}

export async function resolveYouTubeChannelId(handleOrUrl?: string | null): Promise<string | null> {
  const envChannelId = process.env.YOUTUBE_CHANNEL_ID?.trim();
  if (envChannelId && /^UC[\w-]{10,}$/.test(envChannelId)) {
    return envChannelId;
  }

  const raw = (handleOrUrl || process.env.YOUTUBE_CHANNEL_HANDLE || DEFAULT_HANDLE).trim();
  const handle = raw.startsWith('http')
    ? raw.match(/@[A-Za-z0-9_.-]+/)?.[0] || DEFAULT_HANDLE
    : raw.startsWith('@')
      ? raw
      : `@${raw}`;

  // Option 1: Try YouTube Data API forHandle (1 quota unit) if key exists
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (apiKey) {
    try {
      const apiUrl = new URL('https://www.googleapis.com/youtube/v3/channels');
      apiUrl.searchParams.set('part', 'id');
      apiUrl.searchParams.set('forHandle', handle.replace(/^@/, ''));
      apiUrl.searchParams.set('key', apiKey);

      const res = await fetch(apiUrl.toString(), {
        signal: AbortSignal.timeout(8000),
        cache: 'no-store',
      });
      if (res.ok) {
        const json = (await res.json()) as { items?: Array<{ id?: string }> };
        const id = json.items?.[0]?.id;
        if (id && /^UC[\w-]{10,}$/.test(id)) return id;
      }
    } catch {
      // Fall back to channel page inspection
    }
  }

  // Option 2: Resolve UC... channel ID directly from public YouTube channel page
  try {
    const channelPageUrl = `https://www.youtube.com/${handle}`;
    const res = await fetch(channelPageUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(10000),
      cache: 'no-store',
    });

    if (res.ok) {
      const html = await res.text();
      const patterns = [
        /"externalId":"(UC[\w-]+)"/,
        /"channelId":"(UC[\w-]+)"/,
        /<meta[^>]+itemprop=["']identifier["'][^>]+content=["'](UC[\w-]+)["']/i,
        /https:\/\/www\.youtube\.com\/channel\/(UC[\w-]+)/,
      ];
      for (const pattern of patterns) {
        const match = html.match(pattern);
        if (match?.[1]) {
          return match[1];
        }
      }
    }
  } catch {
    // Ignore and return null
  }

  return null;
}

async function fetchVideosViaRss(channelId: string): Promise<ParsedYouTubeVideo[]> {
  const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  const res = await fetch(rssUrl, {
    signal: AbortSignal.timeout(10000),
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`YouTube RSS returned HTTP ${res.status}`);
  }

  const xml = await res.text();
  return parseYouTubeRssXml(xml, channelId);
}

async function fetchVideosViaApi(channelId: string, apiKey: string): Promise<ParsedYouTubeVideo[]> {
  // Uses channels (1 unit) + playlistItems (1 unit) instead of search (100 units)
  const channelRes = await fetch(
    `https://www.googleapis.com/youtube/v3/channels?part=contentDetails&id=${encodeURIComponent(channelId)}&key=${encodeURIComponent(apiKey)}`,
    { signal: AbortSignal.timeout(10000), cache: 'no-store' }
  );

  if (!channelRes.ok) {
    throw new Error(`YouTube Data API channels call failed with HTTP ${channelRes.status}`);
  }

  const channelJson = (await channelRes.json()) as {
    items?: Array<{ contentDetails?: { relatedPlaylists?: { uploads?: string } } }>;
  };

  const uploadsPlaylistId =
    channelJson.items?.[0]?.contentDetails?.relatedPlaylists?.uploads ||
    `UU${channelId.slice(2)}`;

  const listRes = await fetch(
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=25&playlistId=${encodeURIComponent(uploadsPlaylistId)}&key=${encodeURIComponent(apiKey)}`,
    { signal: AbortSignal.timeout(10000), cache: 'no-store' }
  );

  if (!listRes.ok) {
    throw new Error(`YouTube Data API playlistItems call failed with HTTP ${listRes.status}`);
  }

  const listJson = (await listRes.json()) as {
    items?: Array<{
      snippet?: {
        title?: string;
        description?: string;
        publishedAt?: string;
        resourceId?: { videoId?: string };
        thumbnails?: {
          maxres?: { url?: string };
          high?: { url?: string };
          medium?: { url?: string };
        };
      };
    }>;
  };

  const videos: ParsedYouTubeVideo[] = [];
  for (const item of listJson.items ?? []) {
    const snippet = item.snippet;
    const videoId = snippet?.resourceId?.videoId;
    if (!videoId) continue;

    const thumbnailUrl =
      snippet?.thumbnails?.high?.url ||
      snippet?.thumbnails?.medium?.url ||
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    videos.push({
      youtube_video_id: videoId,
      title: snippet?.title || 'Untitled Video',
      description: snippet?.description || '',
      thumbnail_url: thumbnailUrl,
      watch_url: `https://www.youtube.com/watch?v=${videoId}`,
      channel_id: channelId,
      published_at: snippet?.publishedAt
        ? new Date(snippet.publishedAt).toISOString()
        : new Date().toISOString(),
      sync_source: 'api',
      raw_metadata: {
        provider: 'youtube-data-api-v3',
      },
    });
  }

  return videos;
}

/**
 * Fetches latest videos via RSS (primary) or YouTube Data API (fallback)
 * and persists metadata in Supabase while preserving is_featured, is_visible, and category_id.
 */
export async function syncYouTubeChannelVideos(options?: {
  skipRevalidate?: boolean;
}): Promise<YouTubeSyncResult> {
  const service = createServiceSupabaseClient();
  if (!service) {
    return {
      ok: false,
      source: 'none',
      channelId: null,
      fetchedCount: 0,
      insertedCount: 0,
      updatedCount: 0,
      error: 'Supabase service-role credentials are not configured.',
    };
  }

  const { data: settings } = await service
    .from('website_settings')
    .select('youtube_channel_id, youtube_channel_handle, youtube_url')
    .eq('singleton_key', 'default')
    .maybeSingle();

  let channelId = settings?.youtube_channel_id || process.env.YOUTUBE_CHANNEL_ID?.trim() || null;

  if (!channelId) {
    channelId = await resolveYouTubeChannelId(
      settings?.youtube_channel_handle || settings?.youtube_url
    );
    if (channelId) {
      await service
        .from('website_settings')
        .update({ youtube_channel_id: channelId })
        .eq('singleton_key', 'default');
    }
  }

  if (!channelId) {
    const errorMsg =
      'Could not resolve YouTube channel ID automatically. Set YOUTUBE_CHANNEL_ID in .env.local or Website Settings.';
    await service
      .from('website_settings')
      .update({
        last_youtube_sync_at: new Date().toISOString(),
        youtube_sync_status: 'error',
        youtube_sync_error: errorMsg,
      })
      .eq('singleton_key', 'default');

    return {
      ok: false,
      source: 'none',
      channelId: null,
      fetchedCount: 0,
      insertedCount: 0,
      updatedCount: 0,
      error: errorMsg,
    };
  }

  let parsedVideos: ParsedYouTubeVideo[] = [];
  let source: 'rss' | 'api' = 'rss';
  let syncError: string | undefined;

  try {
    parsedVideos = await fetchVideosViaRss(channelId);
    source = 'rss';
  } catch (rssErr) {
    const apiKey = process.env.YOUTUBE_API_KEY?.trim();
    if (apiKey) {
      try {
        parsedVideos = await fetchVideosViaApi(channelId, apiKey);
        source = 'api';
      } catch (apiErr) {
        syncError =
          apiErr instanceof Error ? apiErr.message : 'Both YouTube RSS and Data API failed.';
      }
    } else {
      syncError = rssErr instanceof Error ? rssErr.message : 'YouTube RSS sync failed.';
    }
  }

  if (syncError) {
    await service
      .from('website_settings')
      .update({
        last_youtube_sync_at: new Date().toISOString(),
        youtube_sync_status: 'error',
        youtube_sync_error: syncError,
      })
      .eq('singleton_key', 'default');

    return {
      ok: false,
      source: 'none',
      channelId,
      fetchedCount: 0,
      insertedCount: 0,
      updatedCount: 0,
      error: syncError,
    };
  }

  const nowIso = new Date().toISOString();
  let insertedCount = 0;
  let updatedCount = 0;

  if (parsedVideos.length > 0) {
    const ids = parsedVideos.map((v) => v.youtube_video_id);
    const { data: existingRows } = await service
      .from('youtube_videos')
      .select('youtube_video_id')
      .in('youtube_video_id', ids);

    const existingSet = new Set((existingRows ?? []).map((r) => r.youtube_video_id));
    const toInsert = parsedVideos.filter((v) => !existingSet.has(v.youtube_video_id));
    const toUpdate = parsedVideos.filter((v) => existingSet.has(v.youtube_video_id));

    if (toInsert.length > 0) {
      const { error: insertErr } = await service.from('youtube_videos').insert(
        toInsert.map((v) => ({
          ...v,
          is_featured: false,
          is_visible: true,
          last_synced_at: nowIso,
        }))
      );
      if (insertErr) {
        throw new Error(`Failed inserting synced videos: ${insertErr.message}`);
      }
      insertedCount = toInsert.length;
    }

    // Update metadata only — explicitly preserves admin is_featured, is_visible, and category_id
    for (const v of toUpdate) {
      const { error: updateErr } = await service
        .from('youtube_videos')
        .update({
          title: v.title,
          description: v.description,
          thumbnail_url: v.thumbnail_url,
          watch_url: v.watch_url,
          channel_id: v.channel_id,
          published_at: v.published_at,
          sync_source: v.sync_source,
          raw_metadata: v.raw_metadata,
          last_synced_at: nowIso,
        })
        .eq('youtube_video_id', v.youtube_video_id);

      if (!updateErr) {
        updatedCount += 1;
      }
    }
  }

  await service
    .from('website_settings')
    .update({
      last_youtube_sync_at: nowIso,
      youtube_sync_status: 'success',
      youtube_sync_error: null,
    })
    .eq('singleton_key', 'default');

  if (!options?.skipRevalidate) {
    revalidatePublicSite([CACHE_TAGS.videos, CACHE_TAGS.settings]);
  }

  return {
    ok: true,
    source,
    channelId,
    fetchedCount: parsedVideos.length,
    insertedCount,
    updatedCount,
  };
}

/**
 * Passive staleness guard: ensures periodic sync happens even without an external cron hit,
 * throttled to at most once every 6 hours and never executed per visitor load.
 * Returns true when a fresh sync ran during this call.
 */
export async function maybeAutoSyncVideos(lastSyncedAt: string | null): Promise<boolean> {
  const service = createServiceSupabaseClient();
  if (!service) return false;

  const now = Date.now();
  if (now - lastAutoSyncAttemptAt < AUTO_SYNC_INTERVAL_MS) return false;

  if (lastSyncedAt) {
    const lastMs = new Date(lastSyncedAt).getTime();
    if (!Number.isNaN(lastMs) && now - lastMs < AUTO_SYNC_INTERVAL_MS) {
      return false;
    }
  }

  lastAutoSyncAttemptAt = now;
  try {
    const result = await syncYouTubeChannelVideos({ skipRevalidate: true });
    return result.ok;
  } catch {
    return false;
  }
}
