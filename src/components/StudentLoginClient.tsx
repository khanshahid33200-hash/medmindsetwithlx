'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createBrowserSupabaseClient } from '@/lib/supabase/browser';

interface StudentLoginClientProps {
  nextPath?: string;
}

export function StudentLoginClient({ nextPath = '/mock-tests' }: StudentLoginClientProps) {
  const [checking, setChecking] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [loadingOAuth, setLoadingOAuth] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const supabase = createBrowserSupabaseClient();
        if (!supabase) return;
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!active || !user) return;
        const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
        setUserEmail(user.email ?? null);
        setUserName(String(meta.full_name || meta.name || user.email || 'Student'));
      } finally {
        if (active) setChecking(false);
      }
    }
    void check();
    return () => {
      active = false;
    };
  }, []);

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

      const safeNext = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/mock-tests';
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

  async function handleSignOut() {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    setUserName(null);
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-white/80 bg-white/85 p-7 shadow-xl backdrop-blur-xl sm:p-9">
      {checking ? (
        <div className="py-8 text-center text-sm text-[#486581]">Checking session...</div>
      ) : userEmail ? (
        <div className="space-y-5 text-center">
          <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
            Signed In
          </span>
          <div>
            <h2 className="text-xl font-bold text-[#0B1F3A]">{userName}</h2>
            <p className="mt-1 text-xs text-[#627D98]">{userEmail}</p>
          </div>
          <div className="flex flex-col gap-3">
            <Link
              href={nextPath.startsWith('/') ? nextPath : '/mock-tests'}
              className="w-full rounded-full bg-[#0D7A5F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#095C47]"
            >
              Continue to Mock Tests →
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="w-full rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#486581] hover:bg-slate-50"
            >
              Sign Out
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div>
            <span className="inline-flex rounded-full bg-[#EDF7F4] px-3 py-1 text-xs font-semibold text-[#095C47]">
              Student Portal
            </span>
            <h2 className="mt-3 text-2xl font-bold text-[#0B1F3A]">Sign in with Google</h2>
            <p className="mt-1.5 text-sm text-[#486581]">
              One-click sign-in to attempt mock tests, auto-save answers across devices, and view
              your official rank.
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
            className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#0B1F3A] shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-60"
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
            By signing in, you agree to our{' '}
            <Link href="/privacy-policy" className="font-semibold text-[#0D7A5F] underline">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link href="/disclaimer" className="font-semibold text-[#0D7A5F] underline">
              Educational Terms
            </Link>
            . Only your name, email, and profile photo are collected.
          </p>
        </div>
      )}
    </div>
  );
}
