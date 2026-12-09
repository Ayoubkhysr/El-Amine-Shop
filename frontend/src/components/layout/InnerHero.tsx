import Link from "next/link";
import type { BreadcrumbItem } from "./Breadcrumb";

interface InnerHeroProps {
  breadcrumbs: BreadcrumbItem[];
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
}

export function InnerHero({
  breadcrumbs,
  eyebrow,
  title,
  description,
}: InnerHeroProps) {
  return (
    <section className="bg-cream border-b border-hairline py-9 sm:py-14 lg:py-16">
      <div className="boutique-container flex flex-col items-start">
        <nav aria-label="Fil d'Ariane" className="mb-8 sm:mb-11">
          <ol className="flex flex-wrap items-center gap-y-1 text-xs font-medium text-bronze">
            <li>
              <Link href="/" className="hover:underline underline-offset-4">
                Accueil
              </Link>
            </li>
            {breadcrumbs.map((item, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <li key={`${item.label}-${idx}`} className="inline-flex items-center">
                  <span aria-hidden="true" className="px-2.5 text-gold-deep">
                    /
                  </span>
                  {item.href && !isLast ? (
                    <Link href={item.href} className="hover:underline underline-offset-4">
                      {item.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-ink">
                      {item.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <span className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.18em] uppercase text-bronze">
          <span className="h-px w-8 bg-gold-deep" aria-hidden="true" />
          {eyebrow}
        </span>

        <h1 className="mt-3.5 max-w-3xl font-serif text-[44px] font-medium leading-[0.98] tracking-[-0.03em] text-ink sm:text-[58px] lg:text-[74px]">
          {title}
        </h1>

        {description ? (
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-ink-body sm:text-[15px]">
            {description}
          </p>
        ) : null}
      </div>
    </section>
  );
}
