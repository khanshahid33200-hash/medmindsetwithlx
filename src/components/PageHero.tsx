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
  title,
  highlight,
  description,
  actions,
  aside,
}: PageHeroProps) {
  return (
    <section className="border-b border-slate-200 bg-white">
      <div
        className={`mx-auto max-w-6xl px-4 py-6 sm:px-6 ${
          aside ? 'flex flex-col gap-4 md:flex-row md:items-end md:justify-between' : ''
        }`}
      >
        <div className="max-w-3xl">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#061121] sm:text-3xl">
            {title}
            {highlight ? (
              <>
                {' '}
                <span className="font-editorial italic font-semibold text-[#0B6E53]">
                  {highlight}
                </span>
              </>
            ) : null}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#486581]">
            {description}
          </p>

          {actions && actions.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {actions.map((action) => {
                const className =
                  action.variant === 'secondary'
                    ? 'inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2 text-xs font-semibold text-[#061121] transition-colors hover:border-[#061121]'
                    : 'inline-flex items-center gap-2 rounded-full bg-[#061121] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B6E53]';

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
    </section>
  );
}
