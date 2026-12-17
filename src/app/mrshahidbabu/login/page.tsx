'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BrandMark } from '@/components/BrandMark';
import { createBrowserSupabaseClient } from '@/lib/supabase/browser';

export default function AdminLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('your-project-ref') &&
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.includes('paste-your')
  );

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!isConfigured) {
      setMessage({
        type: 'error',
        text: 'Supabase environment variables are not configured yet. Add them in .env.local first.',
      });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setMessage({
          type: 'error',
          text: error?.message || 'Invalid login credentials.',
        });
        setLoading(false);
        return;
      }

      // Verify this user is the authorized Super Admin in admin_profiles
      const { data: profile, error: profileError } = await supabase
        .from('admin_profiles')
        .select('id, role, is_active')
        .eq('user_id', data.user.id)
        .eq('role', 'super_admin')
        .eq('is_active', true)
        .maybeSingle();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        setMessage({
          type: 'error',
          text: 'Access denied. This account is not registered as the active Super Admin.',
        });
        setLoading(false);
        return;
      }

      router.push('/mrshahidbabu');
      router.refresh();
    } catch {
      setMessage({ type: 'error', text: 'Authentication failed. Please try again.' });
      setLoading(false);
    }
  }

  async function handleResetRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!isConfigured) {
      setMessage({
        type: 'error',
        text: 'Supabase is not configured yet.',
      });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/mrshahidbabu/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });

      if (error) {
        setMessage({ type: 'error', text: error.message });
      } else {
        setMessage({
          type: 'success',
          text: 'If this email belongs to the Super Admin account, a password reset link has been sent.',
        });
      }
    } catch {
      setMessage({ type: 'error', text: 'Could not request password reset.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 sm:p-8">
        <div className="mb-6">
          <BrandMark siteName="MED MINDSET WITH LX" tagline="Super Admin Portal" />
        </div>

        {!isConfigured ? (
          <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
            <p className="font-semibold">Supabase Setup Required</p>
            <p className="mt-1">
              Add <code>NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{' '}
              <code>SUPABASE_SERVICE_ROLE_KEY</code> to <code>.env.local</code>, run the SQL
              migrations, and create your single Super Admin user in Supabase Auth.
            </p>
          </div>
        ) : null}

        {mode === 'login' ? (
          <>
            <h1 className="text-xl font-bold text-[#0B1F3A]">Administrator Sign In</h1>
            <p className="mt-1 text-xs text-[#486581]">
              Restricted to the single Super Admin account. Public registration is disabled.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-sm font-semibold text-[#0B1F3A]">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-sm font-semibold text-[#0B1F3A]"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
                />
              </div>

              {message ? (
                <div
                  className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                    message.type === 'error'
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : 'border-[#BFE3D8] bg-[#EDF7F4] text-[#095C47]'
                  }`}
                >
                  {message.text}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#0D7A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#095C47] disabled:opacity-60"
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-5 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setMessage(null);
                }}
                className="font-semibold text-[#0D7A5F] hover:underline"
              >
                Forgot password?
              </button>
              <Link href="/" className="text-[#486581] hover:text-[#0B1F3A]">
                ← Back to website
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold text-[#0B1F3A]">Reset Super Admin Password</h1>
            <p className="mt-1 text-xs text-[#486581]">
              Enter your Super Admin email to receive a secure password reset link.
            </p>

            <form onSubmit={handleResetRequest} className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-email" className="block text-sm font-semibold text-[#0B1F3A]">
                  Admin Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
                />
              </div>

              {message ? (
                <div
                  className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                    message.type === 'error'
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : 'border-[#BFE3D8] bg-[#EDF7F4] text-[#095C47]'
                  }`}
                >
                  {message.text}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#0B1F3A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#243B53] disabled:opacity-60"
              >
                {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
              </button>
            </form>

            <div className="mt-5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setMessage(null);
                }}
                className="font-semibold text-[#0D7A5F] hover:underline"
              >
                ← Back to Sign In
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
