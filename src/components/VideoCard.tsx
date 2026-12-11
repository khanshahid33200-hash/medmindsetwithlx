import Image from 'next/image';
import type { EducationalCategory, YouTubeVideo } from '@/types/database';

interface VideoCardProps {
  video: YouTubeVideo;
  category?: EducationalCategory | null;
  compact?: boolean;
  dark?: boolean;
}

export function formatPublishedDate(dateIso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(dateIso));
  } catch {
    return '';
  }
}

export function VideoCard({
  video,
  category,
  compact = false,
  dark = false,
}: VideoCardProps) {
  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 ${
        dark
          ? 'glass-dark-panel text-white hover:border-white/30'
          : 'glass-panel text-[#061121] hover:border-[#0B6E53]/40'
      }`}
    >
      <a
        href={video.watch_url}
        target="_blank"
        rel="noopener noreferrer"
        className="relative aspect-video w-full overflow-hidden bg-slate-900/10"
      >
        <Image
          src={video.thumbnail_url}
          alt={video.title}
          fill
          sizes={
            compact
              ? '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 280px'
              : '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 400px'
          }
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-[#061121]/45 via-transparent to-transparent">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-white/85 text-[#061121] shadow-lg backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </span>
        {video.is_featured ? (
          <span className="absolute top-3 left-3 rounded-full border border-white/25 bg-[#061121]/85 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#E7D4A5] uppercase backdrop-blur-md">
            Featured
          </span>
        ) : null}
      </a>

      <div className={`flex flex-1 flex-col justify-between ${compact ? 'p-4' : 'p-5'}`}>
        <div>
          <div
            className={`flex flex-wrap items-center gap-2 text-[11px] font-medium ${
              dark ? 'text-slate-300' : 'text-[#627D98]'
            }`}
          >
            <time dateTime={video.published_at}>{formatPublishedDate(video.published_at)}</time>
            {category ? (
              <>
                <span aria-hidden="true">•</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    dark
                      ? 'bg-white/10 text-[#E7D4A5]'
                      : 'bg-[#EDF7F3] text-[#0B6E53]'
                  }`}
                >
                  {category.name}
                </span>
              </>
            ) : null}
          </div>

          <h3
            className={`mt-2 line-clamp-2 font-bold leading-snug ${
              compact ? 'text-sm' : 'text-base'
            } ${dark ? 'text-white' : 'text-[#061121]'}`}
          >
            <a
              href={video.watch_url}
              target="_blank"
              rel="noopener noreferrer"
              className={`transition-colors ${
                dark ? 'hover:text-[#E7D4A5]' : 'hover:text-[#0B6E53]'
              }`}
            >
              {video.title}
            </a>
          </h3>
        </div>

        <div
          className={`mt-4 border-t pt-3.5 ${
            dark ? 'border-white/10' : 'border-slate-200/70'
          }`}
        >
          <a
            href={video.watch_url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              dark
                ? 'border border-white/20 bg-white/10 text-white hover:bg-[#DC2626] hover:border-[#DC2626]'
                : 'border border-slate-200/80 bg-white/80 text-[#061121] hover:border-[#DC2626] hover:bg-[#DC2626] hover:text-white'
            }`}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            Watch on YouTube
          </a>
        </div>
      </div>
    </article>
  );
}
