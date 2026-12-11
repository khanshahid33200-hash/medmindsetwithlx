import Image from 'next/image';

interface BrandMarkProps {
  siteName: string;
  tagline?: string;
  logoUrl?: string | null;
  compact?: boolean;
}

export function BrandMark({ siteName, tagline, logoUrl, compact = false }: BrandMarkProps) {
  const effectiveLogo = logoUrl || '/logo.png';

  return (
    <div className="inline-flex items-center gap-3">
      <Image
        src={effectiveLogo}
        alt={siteName}
        width={240}
        height={60}
        priority={!compact}
        className={`${compact ? 'h-9' : 'h-10 sm:h-12'} w-auto object-contain`}
      />
      {!effectiveLogo && tagline ? (
        <span className="sr-only">{tagline}</span>
      ) : null}
    </div>
  );
}
