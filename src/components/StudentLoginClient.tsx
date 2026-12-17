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
    <div className="w-full max-w-lg space-y-4">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="space-y-5">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-[#0B1F3A]">Student Sign In</h2>
            <p className="mt-1.5 text-sm text-[#486581]">
              To join the Mock Test, please click <strong>Continue with Google</strong> below to sign
              in.
            </p>
          </div>

          {/* Bilingual Hindi (Devanagari) + English Notice */}
          <div className="rounded-2xl border border-[#BFE3D8] bg-[#EDF7F4] px-4 py-3.5 text-center">
            <p className="text-sm font-bold text-[#095C47]">
              टेस्ट जॉइन करने के लिए &ldquo;Continue with Google&rdquo; पर क्लिक करके लॉगिन करें।
            </p>
            <p className="mt-1 text-xs font-medium text-[#243B53]">
              Click &ldquo;Continue with Google&rdquo; to sign in and open your Mock Tests, Study
              Material, and Live Rankings.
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
            className="flex min-h-[50px] w-full items-center justify-center gap-3 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#0B1F3A] shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60"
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

      {/* Mock Test Instructions Card (Hindi Devanagari + English) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
        <h3 className="text-sm font-bold text-[#0B1F3A]">
          मॉक टेस्ट निर्देश / Mock Test Instructions
        </h3>
        <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#486581]">
          <li>
            • <strong>वन-क्लिक लॉगिन:</strong> पहली बार Google से साइन-इन करते ही आपका छात्र खाता
            अपने आप बन जाएगा — अलग से रजिस्ट्रेशन की आवश्यकता नहीं है।
          </li>
          <li>
            • <strong>टेस्ट अनलॉक और शुरुआत:</strong> लॉगिन के बाद अपने Student Dashboard में{' '}
            <strong>MY MOCK TESTS</strong> खोलें। यहाँ से आप फ्री टेस्ट शुरू कर सकते हैं या
            Cashfree UPI / कार्ड से पेड टेस्ट अनलॉक कर सकते हैं।
          </li>
          <li>
            • <strong>ऑटो-सेव और रिकवरी:</strong> आपके उत्तर ब्राउज़र में सुरक्षित रहते हैं और
            समय-समय पर सर्वर से सिंक होते हैं। यदि पेज रिफ्रेश हो जाए, तो उसी ब्राउज़र और डिवाइस पर
            दोबारा खोलकर बचे हुए समय के साथ टेस्ट जारी रखें।
          </li>
          <li>
            • <strong>टाइमर नियम:</strong> टेस्ट शुरू होने के बाद सर्वर टाइमर चलता रहता है। समय
            समाप्त होने पर टेस्ट अपने आप सबमिट हो जाएगा।
          </li>
          <li>
            • <strong>ऑफिशियल रैंकिंग नियम:</strong> एक बार अनलॉक करने के बाद आप अनलिमिटेड
            प्रैक्टिस री-अटेम्प्ट दे सकते हैं, लेकिन आपकी <strong>पहली सबमिट की गई परीक्षा</strong>{' '}
            ही ऑफिशियल मेरिट लिस्ट / रैंक के लिए मान्य होगी।
          </li>
          <li>
            • <strong>एंटी-चीट और सुरक्षा:</strong> परीक्षा के दौरान टैब बदलने, विंडो छोड़ने या
            स्क्रीनशॉट लेने का प्रयास न करें — टेस्ट स्क्रीन पर आपकी Student ID वॉटरमार्क के रूप में
            अंकित रहती है।
          </li>
          <li>
            • <strong>पेमेंट सहायता:</strong> यदि पेमेंट पूरा होने के बाद भी टेस्ट अनलॉक न दिखे, तो
            कुछ सेकंड प्रतीक्षा करें और <strong>Check Access</strong> या डैशबोर्ड रिफ्रेश करें।
          </li>
        </ul>
      </div>
    </div>
  );
}
