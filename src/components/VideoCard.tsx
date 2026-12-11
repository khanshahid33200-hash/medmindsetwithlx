import Image from 'next/image';
import type { EducationalCategory, YouTubeVideo } from '@/types/database';

interface VideoCardProps {
  video: YouTubeVideo;
  category?: EducationalCategory | null;
  compact?: boolean;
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

export function VideoCard({ video, category, compact = false }: VideoCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-colors hover:border-slate-300">
      <a
        href={video.watch_url}
        target="_blank"
        rel="noopener noreferrer"
        className="relative aspect-video w-full overflow-hidden bg-slate-100"
      >
        <Image
          src={video.thumbnail_url}
          alt={video.title}
          fill
          sizes={
            compact
              ? '(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 200px'
              : '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'
          }
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute inset-0 flex items-center justify-center bg-black/15 opacity-90 transition-opacity group-hover:bg-black/25">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#0B1F3A] shadow-sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </span>
        {video.is_featured ? (
          <span className="absolute top-2 left-2 rounded bg-[#0D7A5F] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
            Featured
          </span>
        ) : null}
      </a>

      <div className={`flex flex-1 flex-col justify-between ${compact ? 'p-3.5' : 'p-5'}`}>
        <div>
          <h3
            className={`line-clamp-2 font-semibold leading-snug text-[#0B1F3A] ${
              compact ? 'text-xs sm:text-[13px]' : 'text-base'
            }`}
          >
            <a
              href={video.watch_url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0D7A5F]"
            >
              {video.title}
            </a>
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-[#627D98]">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <time dateTime={video.published_at}>{formatPublishedDate(video.published_at)}</time>
            {category && !compact ? (
              <span className="ml-1 rounded bg-[#EDF7F4] px-2 py-0.5 font-semibold text-[#095C47]">
                {category.name}
              </span>
            ) : null}
          </div>
        </div>

        <div className={compact ? 'mt-3' : 'mt-4'}>
          <a
            href={video.watch_url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#DC2626] font-semibold text-white transition-colors hover:bg-[#B91C1C] ${
              compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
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
