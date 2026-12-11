export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  return Boolean(
    url &&
      anonKey &&
      !url.includes('your-project-ref') &&
      !anonKey.includes('paste-your') &&
      !anonKey.includes('your-supabase')
  );
}

export function isServiceRoleConfigured(): boolean {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return Boolean(
    isSupabaseConfigured() &&
      serviceKey &&
      !serviceKey.includes('paste-your') &&
      !serviceKey.includes('your-supabase')
  );
}

export function getSiteUrl(): string {
  const url =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://medmindsetwithlx.shahidkhan.site'
      : 'http://localhost:3000');
  return url.replace(/\/+$/, '');
}
