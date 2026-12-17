'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BrandMark } from '@/components/BrandMark';
import { createBrowserSupabaseClient } from '@/lib/supabase/browser';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setMessage({ type: 'error', text: 'Password must be at least 8 characters long.' });
      return;
    }
    if (password !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setMessage({ type: 'error', text: error.message });
      } else {
        setMessage({ type: 'success', text: 'Password updated. Redirecting to Admin Panel...' });
        setTimeout(() => {
          router.push('/mrshahidbabu');
          router.refresh();
        }, 1200);
      }
    } catch {
      setMessage({ type: 'error', text: 'Unable to update password.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 sm:p-8">
        <div className="mb-6">
          <BrandMark siteName="MED MINDSET WITH LX" tagline="Password Reset" />
        </div>
        <h1 className="text-xl font-bold text-[#0B1F3A]">Set New Password</h1>
        <p className="mt-1 text-xs text-[#486581]">
          Choose a strong password for your Super Admin account.
        </p>

        <form onSubmit={handleUpdatePassword} className="mt-6 space-y-4">
          <div>
            <label htmlFor="new-pw" className="block text-sm font-semibold text-[#0B1F3A]">
              New Password
            </label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="confirm-pw" className="block text-sm font-semibold text-[#0B1F3A]">
              Confirm Password
            </label>
            <input
              id="confirm-pw"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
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
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>

        <div className="mt-5 text-xs">
          <Link href="/mrshahidbabu/login" className="font-semibold text-[#0D7A5F] hover:underline">
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
