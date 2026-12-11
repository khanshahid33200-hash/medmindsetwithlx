import { NextResponse } from 'next/server';
import { getVerifiedSuperAdmin } from '@/lib/auth';
import { syncYouTubeChannelVideos } from '@/lib/youtube';

export async function POST() {
  const admin = await getVerifiedSuperAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const result = await syncYouTubeChannelVideos();
  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}
