import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-[75vh] items-center justify-center bg-[#F8F9FB] px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
        <span className="inline-block rounded-full bg-[#007AFF]/10 px-3 py-1 text-xs font-bold tracking-wider text-[#007AFF] uppercase">
          404 · Page Not Found
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          The link may have moved or expired. Jump back to the homepage, explore mock tests, or open your student dashboard.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#007AFF] px-5 text-xs font-bold text-white shadow-xs transition hover:bg-[#0066D6]"
          >
            Go to Homepage
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-slate-200 bg-white px-5 text-xs font-bold text-[#0F172A] transition hover:bg-slate-50"
          >
            Student Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
