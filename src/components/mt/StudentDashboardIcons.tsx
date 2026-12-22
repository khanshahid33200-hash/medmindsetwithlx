export function IconMockTests({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="mtClipGrad" x1="8" y1="6" x2="36" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="mtPlayGrad" x1="26" y1="26" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#06B6D4" />
          <stop offset="1" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <rect x="9" y="8" width="26" height="34" rx="6" fill="url(#mtClipGrad)" />
      <rect x="16" y="4" width="12" height="7" rx="3" fill="#93C5FD" />
      <path d="M15 19h14M15 25h11M15 31h8" stroke="#EFF6FF" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="34" cy="34" r="9" fill="url(#mtPlayGrad)" stroke="#FFFFFF" strokeWidth="2" />
      <path d="M31.8 30.5v7l6-3.5-6-3.5Z" fill="#FFFFFF" />
    </svg>
  );
}

export function IconStudyPdfs({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="pdfBook1" x1="8" y1="8" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#10B981" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="pdfBook2" x1="12" y1="14" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" />
          <stop offset="1" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <rect x="8" y="8" width="26" height="30" rx="5" fill="url(#pdfBook1)" />
      <rect x="14" y="13" width="26" height="29" rx="5" fill="url(#pdfBook2)" stroke="#FFFFFF" strokeWidth="1.5" />
      <path d="M20 22h14M20 28h14M20 34h9" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M31 13v10l3.5-2.5L38 23V13h-7Z" fill="#FBBF24" />
    </svg>
  );
}

export function IconPayHistory({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="walletGrad" x1="6" y1="10" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#3730A3" />
        </linearGradient>
        <linearGradient id="coinGrad" x1="27" y1="24" x2="43" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <rect x="6" y="11" width="32" height="26" rx="6" fill="url(#walletGrad)" />
      <path d="M10 11l20-4a3 3 0 0 1 3.5 2.4L34 11H10Z" fill="#A5B4FC" />
      <rect x="24" y="19" width="14" height="9" rx="3" fill="#4338CA" />
      <circle cx="35" cy="33" r="9" fill="url(#coinGrad)" stroke="#FFFFFF" strokeWidth="2" />
      <path
        d="M32 29.5h6M32 32.5h5M34.5 29.5c1.5 0 2.5 1 2.5 2.2 0 1.4-1 2.3-2.5 2.3H32l4 4"
        stroke="#78350F"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconProfile({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="profGrad" x1="8" y1="6" x2="36" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563EB" />
          <stop offset="1" stopColor="#1E3A8A" />
        </linearGradient>
      </defs>
      <circle cx="22" cy="16" r="8" fill="url(#profGrad)" />
      <path d="M8 39c0-7.2 6.3-12 14-12s14 4.8 14 12v2H8v-2Z" fill="url(#profGrad)" />
      <circle cx="35" cy="34" r="8" fill="#E2E8F0" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="35" cy="34" r="3" fill="#1E40AF" />
    </svg>
  );
}

export function IconOffers({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="giftGrad" x1="8" y1="16" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F59E0B" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <rect x="8" y="20" width="32" height="22" rx="5" fill="url(#giftGrad)" />
      <rect x="6" y="14" width="36" height="8" rx="3" fill="#FBBF24" />
      <rect x="21" y="14" width="6" height="28" fill="#FEF3C7" />
      <path d="M24 14c-3.5-5.5-9-5-9-1.5 0 2.5 4.5 1.5 9 1.5Zm0 0c3.5-5.5 9-5 9-1.5 0 2.5-4.5 1.5-9 1.5Z" fill="#FEF3C7" />
    </svg>
  );
}

export function IconSupport({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="supGrad" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#14B8A6" />
          <stop offset="1" stopColor="#0F766E" />
        </linearGradient>
      </defs>
      <path
        d="M11 26v-3a13 13 0 0 1 26 0v3"
        stroke="url(#supGrad)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <rect x="7" y="23" width="7" height="13" rx="3.5" fill="url(#supGrad)" />
      <rect x="34" y="23" width="7" height="13" rx="3.5" fill="url(#supGrad)" />
      <path d="M36 35c0 4-4 6-9 6h-3" stroke="#0F766E" strokeWidth="3" strokeLinecap="round" />
      <rect x="20" y="39" width="7" height="4" rx="2" fill="#0F766E" />
    </svg>
  );
}

export function IconGoldStar({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="starGrad" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5Z"
        fill="url(#starGrad)"
      />
    </svg>
  );
}

export function IconTrophy({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="trophyGrad" x1="5" y1="3" x2="19" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FBBF24" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <path d="M7 4h10v6a5 5 0 0 1-10 0V4Z" fill="url(#trophyGrad)" />
      <path d="M7 6H4.5a1.5 1.5 0 0 0 0 3H7M17 6h2.5a1.5 1.5 0 0 1 0 3H17" stroke="#F59E0B" strokeWidth="1.8" />
      <path d="M12 15v4M8.5 20h7" stroke="#B45309" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconTestsBadge({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="3" width="14" height="18" rx="3" fill="#2563EB" />
      <path d="M8 9h6M8 13h4" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="17" cy="17" r="4.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.4" />
      <path d="m15.3 17 1.1 1.1 2.2-2.2" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconTargetBullseye({ className = 'h-20 w-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="3" />
      <circle cx="32" cy="32" r="18" fill="#FFFFFF" />
      <circle cx="32" cy="32" r="11" fill="#2563EB" />
      <circle cx="32" cy="32" r="5" fill="#FBBF24" />
      <path d="M34 30L52 12M52 12h-7M52 12v7" stroke="#FDE047" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BottomNavIcon({
  id,
  active,
}: {
  id: 'home' | 'tests' | 'materials' | 'payments' | 'profile';
  active: boolean;
}) {
  const cls = `h-5 w-5 ${active ? 'text-[#007AFF]' : 'text-slate-500'}`;
  if (id === 'home') {
    return (
      <svg viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.9} className={cls} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5Z" />
      </svg>
    );
  }
  if (id === 'tests') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} className={cls} aria-hidden="true">
        <rect x="5" y="4" width="14" height="17" rx="2.5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.15 : 0} />
        <path strokeLinecap="round" d="M9 9h6M9 13h6M9 17h4" />
      </svg>
    );
  }
  if (id === 'materials') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} className={cls} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v18H7.5A2.5 2.5 0 0 0 5 22V4.5Z" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.15 : 0} />
        <path strokeLinecap="round" d="M9 7h6M9 11h6" />
      </svg>
    );
  }
  if (id === 'payments') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} className={cls} aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2.5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.15 : 0} />
        <path strokeLinecap="round" d="M3 10h18M7 15h4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} className={cls} aria-hidden="true">
      <circle cx="12" cy="8" r="4" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.15 : 0} />
      <path strokeLinecap="round" d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
    </svg>
  );
}
