'use client';

import { useEffect } from 'react';

interface AdUnitProps {
  slot: string;
  format?: 'auto' | 'rectangle' | 'horizontal' | 'vertical';
  className?: string;
}

export function AdUnit({ slot, format = 'auto', className = '' }: AdUnitProps) {
  const client = (process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID || '').trim();

  useEffect(() => {
    if (!client) return;
    try {
      const win = window as unknown as { adsbygoogle?: unknown[] };
      (win.adsbygoogle = win.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense push errors in dev or ad-blocked browsers
    }
  }, [client, slot]);

  if (!client) return null;

  return (
    <div className={`min-h-[100px] w-full overflow-hidden ${className}`}>
      <ins
        className="adsbygoogle block"
        style={{ display: 'block' }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  );
}
