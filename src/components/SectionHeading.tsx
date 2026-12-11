interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  centered?: boolean;
}

export function SectionHeading({
  title,
  subtitle,
  centered = false,
}: SectionHeadingProps) {
  if (centered) {
    return (
      <div className="text-center">
        <div className="flex items-center justify-center gap-4">
          <span className="hidden h-px w-14 bg-slate-300 sm:block" />
          <h2 className="text-2xl font-bold text-[#0B1F3A] sm:text-3xl">{title}</h2>
          <span className="hidden h-px w-14 bg-slate-300 sm:block" />
        </div>
        {subtitle ? (
          <p className="mx-auto mt-2 max-w-2xl text-sm text-[#486581] sm:text-base">
            {subtitle}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-[#0B1F3A] sm:text-3xl">{title}</h2>
      {subtitle ? (
        <p className="mt-2 max-w-2xl text-sm text-[#486581] sm:text-base">{subtitle}</p>
      ) : null}
    </div>
  );
}
