interface SocialCardsGridProps {
  youtubeUrl: string;
  instagramUrl: string;
  whatsappUrl: string;
  youtubeText?: string;
  instagramText?: string;
  whatsappText?: string;
}

export function SocialCardsGrid({
  youtubeUrl,
  instagramUrl,
  whatsappUrl,
  youtubeText = 'Watch educational lectures and examination analysis.',
  instagramText = 'Follow educational reels and updates.',
  whatsappText = 'Join the student community.',
}: SocialCardsGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <a
        href={youtubeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="glass-panel flex flex-col justify-between rounded-2xl p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#DC2626]/50"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#DC2626] text-white shadow-xs">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
          <span className="text-sm font-bold text-[#061121]">YouTube</span>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#486581]">{youtubeText}</p>
        <span className="mt-4 text-xs font-semibold text-[#DC2626]">Open Channel →</span>
      </a>

      <a
        href={instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="glass-panel flex flex-col justify-between rounded-2xl p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E1306C]/50"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#E1306C] text-white shadow-xs">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="5" />
              <circle cx="12" cy="12" r="4" />
            </svg>
          </span>
          <span className="text-sm font-bold text-[#061121]">Instagram</span>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#486581]">{instagramText}</p>
        <span className="mt-4 text-xs font-semibold text-[#E1306C]">Follow Updates →</span>
      </a>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex flex-col justify-between rounded-2xl border border-[#BFE3D8] bg-[#EDF7F3]/85 p-5 shadow-xs backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-[#0B6E53]"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-xs">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Z" />
            </svg>
          </span>
          <span className="text-sm font-bold text-[#061121]">WhatsApp</span>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#243B53]">{whatsappText}</p>
        <span className="mt-4 text-xs font-semibold text-[#0B6E53]">Join Community →</span>
      </a>
    </div>
  );
}
