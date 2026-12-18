import { NextResponse } from 'next/server';

export const dynamic = 'force-static';

export function GET() {
  const raw = (process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID || '').trim();
  const pubId = raw.startsWith('ca-pub-')
    ? raw.slice(3)
    : raw.startsWith('pub-')
      ? raw
      : '';

  const body = pubId
    ? `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`
    : '# Set NEXT_PUBLIC_ADSENSE_PUBLISHER_ID=ca-pub-XXXXXXXXXXXXXXXX to publish your AdSense ads.txt record.\n';

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
