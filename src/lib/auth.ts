import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/env';
import type { AdminProfile } from '@/types/database';

export interface VerifiedAdminSession {
  userId: string;
  email: string;
  profile: AdminProfile;
}

/**
 * Server-side Super Admin verification.
 * Verifies both valid Supabase Auth session AND active super_admin record in admin_profiles.
 */
export async function getVerifiedSuperAdmin(): Promise<VerifiedAdminSession | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from('admin_profiles')
    .select('id, user_id, email, full_name, role, is_active')
    .eq('user_id', user.id)
    .eq('role', 'super_admin')
    .eq('is_active', true)
    .maybeSingle();

  if (profileError || !profile) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? profile.email,
    profile: profile as AdminProfile,
  };
}

export async function requireSuperAdmin(): Promise<VerifiedAdminSession> {
  const session = await getVerifiedSuperAdmin();
  if (!session) {
    redirect('/mrshahidbabu/login');
  }
  return session;
}
