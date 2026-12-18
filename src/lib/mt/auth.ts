import { getVerifiedSuperAdmin, type VerifiedAdminSession } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createServiceSupabaseClient } from '@/lib/supabase/service';
import { MtApiError } from '@/lib/mt/errors';

export interface VerifiedStudentSession {
  studentId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
}

/**
 * Server-side student authentication helper.
 * Reuses existing Supabase httpOnly session cookies.
 */
export async function requireStudent(): Promise<VerifiedStudentSession> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new MtApiError('SERVICE_UNAVAILABLE', 'Authentication is not configured.', 503);
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new MtApiError('UNAUTHORIZED', 'Please sign in with Google to continue.', 401);
  }

  const bannedUntil = (user as { banned_until?: string | null }).banned_until;
  if (bannedUntil && new Date(bannedUntil).getTime() > Date.now()) {
    throw new MtApiError(
      'ACCOUNT_BLOCKED',
      'Your account has been blocked by the administrator.',
      403
    );
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    String(meta.full_name || meta.name || user.email?.split('@')[0] || 'Student').trim();
  const avatarUrl = typeof meta.avatar_url === 'string' ? meta.avatar_url : null;

  return {
    studentId: user.id,
    email: user.email ?? '',
    fullName,
    avatarUrl,
  };
}

/**
 * Server-side Super Admin verification helper for /api/admin/mt/* routes.
 */
export async function requireAdmin(): Promise<VerifiedAdminSession> {
  const admin = await getVerifiedSuperAdmin();
  if (!admin) {
    throw new MtApiError('UNAUTHORIZED', 'Admin access required.', 401);
  }
  return admin;
}

export function getMtServiceDb() {
  const db = createServiceSupabaseClient();
  if (!db) {
    throw new MtApiError('SERVICE_UNAVAILABLE', 'Database service role is not configured.', 503);
  }
  return db;
}

export async function writeMtAuditLog(
  adminId: string,
  action: string,
  entity: string,
  entityId: string,
  meta: Record<string, unknown> = {}
) {
  const db = getMtServiceDb();
  await db.from('mt_audit_logs').insert({
    admin_id: adminId,
    action,
    entity,
    entity_id: entityId,
    meta,
  });
}
