import { NextResponse, type NextRequest } from 'next/server';
import { getVerifiedSuperAdmin } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);

const MAX_FILE_BYTES = 3 * 1024 * 1024; // 3 MB for logos, teacher photos, cover images

export async function POST(request: NextRequest) {
  const admin = await getVerifiedSuperAdmin();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: 'Supabase is not configured.' },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const kind = String(formData.get('kind') || 'logo').replace(/[^a-z0-9_-]/gi, '');

    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'No image file provided.' }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Unsupported image format. Allowed: PNG, JPG, WebP, SVG, ICO.',
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Image size must be 3 MB or smaller.' },
        { status: 400 }
      );
    }

    const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
    const filePath = `${kind}-${Date.now()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from('site-assets')
      .upload(filePath, buffer, {
        contentType: file.type,
        cacheControl: '31536000',
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json({ ok: false, error: uploadError.message }, { status: 500 });
    }

    const { data: publicData } = supabase.storage.from('site-assets').getPublicUrl(filePath);

    return NextResponse.json({ ok: true, url: publicData.publicUrl }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, error: 'Upload failed.' }, { status: 500 });
  }
}
