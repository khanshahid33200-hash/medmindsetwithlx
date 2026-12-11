import Link from 'next/link';

interface PageHeroAction {
  label: string;
  href: string;
  variant?: 'primary' | 'secondary';
  external?: boolean;
}

interface PageHeroProps {
  badge: string;
  title: string;
  highlight?: string;
  description: string;
  actions?: PageHeroAction[];
  aside?: React.ReactNode;
}

export function PageHero({
  badge,
  title,
  highlight,
  description,
  actions,
  aside,
}: PageHeroProps) {
  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-[#F8FAFC] via-white to-[#ECFDF5]">
      <div
        className="pointer-events-none absolute top-6 right-10 hidden text-[#0D7A5F]/10 lg:block"
        aria-hidden="true"
      >
        <svg width="96" height="96" viewBox="0 0 64 64" fill="currentColor">
          <rect x="24" y="6" width="16" height="52" rx="4" />
          <rect x="6" y="24" width="52" height="16" rx="4" />
        </svg>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
        <div
          className={`flex flex-col gap-6 ${
            aside ? 'md:flex-row md:items-end md:justify-between' : ''
          }`}
        >
          <div className="max-w-3xl">
            <span className="inline-flex items-center rounded-full bg-[#0D7A5F] px-3.5 py-1 text-[11px] font-bold tracking-wider text-white uppercase">
              {badge}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-4xl">
              {title}
              {highlight ? (
                <>
                  {' '}
                  <span className="text-[#0D7A5F]">{highlight}</span>
                </>
              ) : null}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#486581]">
              {description}
            </p>

            {actions && actions.length > 0 ? (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {actions.map((action) => {
                  const className =
                    action.variant === 'secondary'
                      ? 'inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] transition-colors hover:border-[#0B1F3A] hover:bg-slate-50'
                      : 'inline-flex items-center gap-2 rounded-full bg-[#0D7A5F] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#095C47]';

                  return action.external ? (
                    <a
                      key={action.label}
                      href={action.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={className}
                    >
                      {action.label}
                    </a>
                  ) : (
                    <Link key={action.label} href={action.href} className={className}>
                      {action.label}
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>

          {aside ? <div className="shrink-0">{aside}</div> : null}
        </div>
      </div>
    </section>
  );
}
