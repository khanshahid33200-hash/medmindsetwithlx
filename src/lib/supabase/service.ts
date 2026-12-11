import { createClient } from '@supabase/supabase-js';
import { isServiceRoleConfigured } from '@/lib/env';

/**
 * Server-only Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 * NEVER import this module in any client component.
 */
export function createServiceSupabaseClient() {
  if (typeof window !== 'undefined') {
    throw new Error('createServiceSupabaseClient cannot be called in the browser.');
  }

  if (!isServiceRoleConfigured()) {
    return null;
  }

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
