interface PageHeaderProps {
  kicker: string;
  title: string;
  subtitle?: string;
}

export function PageHeader({ kicker, title, subtitle }: PageHeaderProps) {
  return (
    <section className="border-b border-[#DEDAD0] bg-[#E8F2FF]/55">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A6614]">{kicker}</p>
        <h1 className="mt-3 max-w-3xl font-serif text-4xl font-semibold tracking-tight text-[#091D50] sm:text-5xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#334155] sm:text-lg">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}
