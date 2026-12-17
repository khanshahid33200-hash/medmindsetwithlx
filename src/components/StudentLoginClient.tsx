'use client';

import Link from 'next/link';
import { useState } from 'react';
import { createBrowserSupabaseClient } from '@/lib/supabase/browser';

interface StudentLoginClientProps {
  nextPath?: string;
  initialError?: string;
}

export function StudentLoginClient({
  nextPath = '/dashboard',
  initialError,
}: StudentLoginClientProps) {
  const [loadingOAuth, setLoadingOAuth] = useState(false);
  const [error, setError] = useState<string | null>(initialError || null);

  async function handleGoogleLogin() {
    setError(null);
    setLoadingOAuth(true);
    try {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        setError('Authentication service is not configured.');
        setLoadingOAuth(false);
        return;
      }

      const safeNext =
        nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/dashboard';
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });

      if (oauthErr) {
        setError(oauthErr.message);
        setLoadingOAuth(false);
      }
    } catch {
      setError('Could not start Google sign-in. Please try again.');
      setLoadingOAuth(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[#0B1F3A]">Student Sign In</h2>
          <p className="mt-1.5 text-sm text-[#486581]">
            Sign in with your Google account to open your mock tests, study materials, and rankings.
          </p>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        ) : null}

        <button
          type="button"
          disabled={loadingOAuth}
          onClick={() => void handleGoogleLogin()}
          className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#0B1F3A] shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          {loadingOAuth ? 'Redirecting to Google...' : 'Continue with Google'}
        </button>

        <p className="text-center text-xs leading-relaxed text-[#627D98]">
          By continuing, you agree to our{' '}
          <Link href="/terms-and-conditions" className="font-semibold text-[#0D7A5F] underline">
            Terms &amp; Conditions
          </Link>{' '}
          and{' '}
          <Link href="/privacy-policy" className="font-semibold text-[#0D7A5F] underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
