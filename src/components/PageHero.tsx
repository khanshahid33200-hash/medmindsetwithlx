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
    <section className="bg-glass-canvas relative overflow-hidden border-b border-white/70">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <div
          className={`glass-panel rounded-3xl p-7 sm:p-10 ${
            aside ? 'flex flex-col gap-6 md:flex-row md:items-end md:justify-between' : ''
          }`}
        >
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D4E8DF] bg-white/90 px-3.5 py-1 text-[11px] font-bold tracking-[0.16em] text-[#0B6E53] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B8923E]" />
              {badge}
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#061121] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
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
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#486581]">
              {description}
            </p>

            {actions && actions.length > 0 ? (
              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                {actions.map((action) => {
                  const className =
                    action.variant === 'secondary'
                      ? 'inline-flex items-center gap-2 rounded-full border border-slate-300/80 bg-white/85 px-6 py-2.5 text-sm font-semibold text-[#061121] backdrop-blur-md transition-all hover:border-[#061121] hover:bg-white'
                      : 'inline-flex items-center gap-2 rounded-full bg-[#061121] px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#0B6E53]';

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
