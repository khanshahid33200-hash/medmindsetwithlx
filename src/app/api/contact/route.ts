import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { createPublicSupabaseClient } from '@/lib/supabase/public';
import { createServiceSupabaseClient } from '@/lib/supabase/service';
import { contactFormSchema } from '@/lib/validation';

// In-memory rate-limit fallback when Supabase service key isn't configured locally
const memoryRateMap = new Map<string, number[]>();

function hashClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const realIp = request.headers.get('x-real-ip') || '';
  const ip = forwarded.split(',')[0]?.trim() || realIp || 'unknown';
  const salt = process.env.CRON_SECRET || 'med-mindset-contact-salt';
  return createHash('sha256').update(`${ip}:${salt}`).digest('hex').slice(0, 32);
}

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json();
    const parsed = contactFormSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || 'Invalid form fields.',
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Honeypot check: bots often fill hidden `website` fields
    if (data.website && data.website.trim().length > 0) {
      return NextResponse.json({ ok: true, message: 'Message received.' }, { status: 200 });
    }

    // Timing check: reject instant automated submissions (< 1.5 seconds)
    if (typeof data.startedAt === 'number' && Date.now() - data.startedAt < 1500) {
      return NextResponse.json(
        { ok: false, error: 'Please wait a moment before submitting your message.' },
        { status: 400 }
      );
    }

    const ipHash = hashClientIp(request);
    const oneHourAgoIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Contact database is not configured yet. Please reach us directly via email or WhatsApp.',
        },
        { status: 503 }
      );
    }

    const serviceClient = createServiceSupabaseClient();

    // Enforce rate limit (max 5 contact submissions per hour per IP hash)
    if (serviceClient) {
      const { count } = await serviceClient
        .from('contact_messages')
        .select('id', { count: 'exact', head: true })
        .eq('ip_hash', ipHash)
        .gte('created_at', oneHourAgoIso);

      if (typeof count === 'number' && count >= 5) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Too many messages sent recently. Please try again in an hour.',
          },
          { status: 429 }
        );
      }
    } else {
      const now = Date.now();
      const recent = (memoryRateMap.get(ipHash) ?? []).filter((ts) => now - ts < 3600_000);
      if (recent.length >= 5) {
        return NextResponse.json(
          { ok: false, error: 'Too many messages sent recently. Please try again later.' },
          { status: 429 }
        );
      }
      recent.push(now);
      memoryRateMap.set(ipHash, recent);
    }

    const writer = serviceClient ?? createPublicSupabaseClient();
    if (!writer) {
      return NextResponse.json(
        { ok: false, error: 'Database connection unavailable.' },
        { status: 503 }
      );
    }

    const { error: insertError } = await writer.from('contact_messages').insert({
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      category: data.category,
      subject: data.subject,
      message: data.message,
      status: 'unread',
      ip_hash: ipHash,
      user_agent: (request.headers.get('user-agent') || '').slice(0, 250) || null,
    });

    if (insertError) {
      return NextResponse.json(
        { ok: false, error: 'Unable to save your message right now. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message: 'Thank you for reaching out. Your message has been received.',
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Malformed request payload.' },
      { status: 400 }
    );
  }
}
