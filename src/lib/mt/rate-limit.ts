import { MtApiError } from '@/lib/mt/errors';
import { getMtServiceDb } from '@/lib/mt/auth';

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const MT_RATE_LIMITS = {
  admin: envInt('RATE_LIMIT_ADMIN_PER_MIN', 120),
  csvImportExport: envInt('RATE_LIMIT_CSV_PER_MIN', 6),
  publicList: envInt('RATE_LIMIT_PUBLIC_LIST_PER_MIN', 60),
  paymentsCreate: envInt('RATE_LIMIT_PAYMENTS_CREATE_PER_MIN', 5),
  paymentsStatus: envInt('RATE_LIMIT_PAYMENTS_STATUS_PER_MIN', 20),
  attemptStart: envInt('RATE_LIMIT_ATTEMPT_START_PER_MIN', 6),
  attemptPaper: envInt('RATE_LIMIT_ATTEMPT_PAPER_PER_MIN', 10),
  attemptSync: envInt('RATE_LIMIT_ATTEMPT_SYNC_PER_MIN', 30),
  attemptSubmit: envInt('RATE_LIMIT_ATTEMPT_SUBMIT_PER_MIN', 6),
  attemptResult: envInt('RATE_LIMIT_ATTEMPT_RESULT_PER_MIN', 20),
  leaderboard: envInt('RATE_LIMIT_LEADERBOARD_PER_MIN', 30),
} as const;

interface MemBucket {
  count: number;
  resetAt: number;
}

const memBuckets = new Map<string, MemBucket>();
let lastPruneAt = 0;

function checkMemoryRateLimit(key: string, windowSeconds: number, maxHits: number): void {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  if (now - lastPruneAt > 60_000 && memBuckets.size > 500) {
    lastPruneAt = now;
    for (const [k, v] of memBuckets.entries()) {
      if (v.resetAt <= now) memBuckets.delete(k);
    }
  }

  const existing = memBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    memBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  existing.count += 1;
  if (existing.count > maxHits) {
    const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    throw new MtApiError(
      'RATE_LIMITED',
      'Too many requests. Please wait a moment and try again.',
      429,
      { 'Retry-After': String(retryAfter) }
    );
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const realIp = request.headers.get('x-real-ip') || '';
  return forwarded.split(',')[0]?.trim() || realIp || 'unknown';
}

export async function checkMtRateLimit(
  key: string,
  windowSeconds: number,
  maxHits: number,
  options?: { skipDb?: boolean }
): Promise<void> {
  // Always check in-memory first to block bursts with zero database traffic
  checkMemoryRateLimit(key, windowSeconds, maxHits);

  if (options?.skipDb) {
    return;
  }

  const db = getMtServiceDb();
  const { data, error } = await db.rpc('mt_rate_limit_hit', {
    p_key: key,
    p_window_seconds: windowSeconds,
    p_max_hits: maxHits,
  });

  if (error) {
    // Do not block legitimate traffic if migration/RPC isn't ready yet, log structured warning
    console.warn(JSON.stringify({ event: 'mt_rate_limit_rpc_error', message: error.message }));
    return;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (row && row.allowed === false) {
    const retryAfter = Number(row.retry_after ?? windowSeconds);
    throw new MtApiError(
      'RATE_LIMITED',
      'Too many requests. Please wait a moment and try again.',
      429,
      { 'Retry-After': String(Math.max(1, retryAfter)) }
    );
  }
}
