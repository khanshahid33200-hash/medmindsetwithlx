interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  centered?: boolean;
  dark?: boolean;
}

export function SectionHeading({
  title,
  subtitle,
  eyebrow,
  centered = false,
  dark = false,
}: SectionHeadingProps) {
  if (centered) {
    return (
      <div className="text-center">
        {eyebrow ? (
          <p
            className={`text-[11px] font-bold tracking-[0.2em] uppercase ${
              dark ? 'text-[#E7D4A5]' : 'text-[#0B6E53]'
            }`}
          >
            {eyebrow}
          </p>
        ) : null}
        <div className="mt-2 flex items-center justify-center gap-4">
          <span
            className={`hidden h-px w-12 sm:block ${
              dark ? 'bg-white/20' : 'bg-[#D4CFC5]'
            }`}
          />
          <h2
            className={`text-2xl font-bold tracking-tight sm:text-3xl ${
              dark ? 'text-white' : 'text-[#071426]'
            }`}
          >
            {title}
          </h2>
          <span
            className={`hidden h-px w-12 sm:block ${
              dark ? 'bg-white/20' : 'bg-[#D4CFC5]'
            }`}
          />
        </div>
        {subtitle ? (
          <p
            className={`mx-auto mt-2.5 max-w-2xl text-sm sm:text-base ${
              dark ? 'text-slate-300' : 'text-[#486581]'
            }`}
          >
            {subtitle}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      {eyebrow ? (
        <p
          className={`text-[11px] font-bold tracking-[0.2em] uppercase ${
            dark ? 'text-[#E7D4A5]' : 'text-[#0B6E53]'
          }`}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={`mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl ${
          dark ? 'text-white' : 'text-[#071426]'
        }`}
      >
        {title}
      </h2>
      {subtitle ? (
        <p
          className={`mt-2 max-w-2xl text-sm sm:text-base ${
            dark ? 'text-slate-300' : 'text-[#486581]'
          }`}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
