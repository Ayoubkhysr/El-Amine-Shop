import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCategoriesTree } from "@/lib/services/storefront.service";
import { InnerHero } from "@/components/layout/InnerHero";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nos gammes",
  description:
    "Explorez les 5 gammes El Amine Shop : Cuisine & Nomade, Décoration & Maison, Cadeaux, Enfants et Packs.",
};

export default async function GammesPage() {
  const categories = await getCategoriesTree();

  return (
    <div>
      <InnerHero
        breadcrumbs={[{ label: "Nos gammes" }]}
        eyebrow="Trouvez votre bonheur"
        title={
          <>
            Cinq univers pour <em>chaque moment.</em>
          </>
        }
        description="Explorez nos gammes pensées pour accompagner votre quotidien, embellir la maison et célébrer les personnes qui comptent."
      />

      <section className="boutique-container py-16 sm:py-22">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((gamme) => (
            <article
              key={gamme.id}
              className="group flex flex-col border border-hairline bg-surface"
            >
              <Link
                href={`/gammes/${gamme.slug}`}
                className="relative aspect-[4/3] w-full overflow-hidden bg-subtle"
              >
                {gamme.imageUrl ? (
                  <Image
                    src={gamme.imageUrl}
                    alt={gamme.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  />
                ) : null}
              </Link>

              <div className="flex flex-1 flex-col p-6 sm:p-7">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-serif text-[28px] font-medium leading-tight text-ink">
                    <Link
                      href={`/gammes/${gamme.slug}`}
                      className="hover:text-bronze transition-colors"
                    >
                      {gamme.name}
                    </Link>
                  </h2>
                  <span className="shrink-0 text-xs font-medium text-ink-muted">
                    {gamme.productCount}{" "}
                    {gamme.productCount > 1 ? "articles" : "article"}
                  </span>
                </div>

                {gamme.description ? (
                  <p className="mt-3 text-sm leading-relaxed text-ink-body">
                    {gamme.description}
                  </p>
                ) : null}

                {gamme.children && gamme.children.length > 0 ? (
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {gamme.children.map((sub) => (
                      <li key={sub.id}>
                        <Link
                          href={`/categories/${sub.slug}`}
                          className="inline-flex min-h-9 items-center border border-hairline bg-cream px-3 text-xs font-medium text-ink hover:border-bronze hover:text-bronze transition-colors"
                        >
                          {sub.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="mt-auto pt-6">
                  <Link
                    href={`/gammes/${gamme.slug}`}
                    className="inline-flex min-h-11 items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-bronze hover:underline underline-offset-4"
                  >
                    <span>Explorer la gamme</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
