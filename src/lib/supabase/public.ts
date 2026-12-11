import { createClient } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/lib/env';

/**
 * Stateless public Supabase client (anon key, no cookies).
 * Safe to call inside unstable_cache and static/ISR rendering.
 */
export function createPublicSupabaseClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
