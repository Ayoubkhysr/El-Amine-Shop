import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Heart, Package, Sparkles } from "lucide-react";
import { getPublicSettings } from "@/lib/services/storefront.service";
import { InnerHero } from "@/components/layout/InnerHero";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "À propos",
  description:
    "Découvrez l'histoire, les valeurs et la sélection de la maison El Amine Shop en Tunisie.",
};

export default async function AboutPage() {
  const settings = await getPublicSettings();
  const { aboutConfig } = settings;
  const pillarIcons = [Heart, Sparkles, Package];

  return (
    <div>
      <InnerHero
        breadcrumbs={[{ label: "À propos" }]}
        eyebrow="L'histoire El Amine Shop"
        title={
          aboutConfig.heroTitle ? (
            aboutConfig.heroTitle
          ) : (
            <>
              Le bonheur est dans <em>les détails.</em>
            </>
          )
        }
        description={aboutConfig.heroSubtitle}
      />

      {/* Story Split matching reference .story-layout */}
      <section className="boutique-container py-16 sm:py-24">
        <div className="flex flex-col items-stretch gap-12 lg:flex-row lg:items-center lg:gap-24">
          <div className="relative h-[320px] sm:h-[480px] w-full lg:w-[48%] shrink-0 overflow-hidden bg-subtle">
            <Image
              src={
                aboutConfig.imageUrl &&
                aboutConfig.imageUrl !== "/uploads/seed/about-atelier.webp" &&
                aboutConfig.imageUrl !== "/boutique-still-life.png"
                  ? aboutConfig.imageUrl
                  : "/boutique-still-life.webp"
              }
              alt="Objets choisis par El Amine Shop pour embellir la maison"
              fill
              sizes="(max-width: 1024px) 100vw, 48vw"
              className="object-cover"
            />
          </div>

          <div className="max-w-[520px]">
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
              Notre univers
            </span>
            <h2 className="mt-3.5 font-serif text-[40px] font-medium leading-[1.02] text-ink sm:text-[52px]">
              {aboutConfig.storyTitle}
            </h2>
            <div className="my-6 h-px w-12 bg-gold-deep" aria-hidden="true" />

            <div className="space-y-4 text-sm leading-[1.85] text-ink-body sm:text-[15px]">
              {aboutConfig.storyParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {aboutConfig.craftsmanshipQuote ? (
              <blockquote className="mt-7 border-s-2 border-gold-deep ps-5 font-serif text-xl italic text-ink">
                « {aboutConfig.craftsmanshipQuote} »
              </blockquote>
            ) : null}

            <Link
              href="/produits"
              className="mt-8 inline-flex min-h-11 items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-bronze hover:underline underline-offset-4"
            >
              <span>Découvrir notre sélection</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Values Section matching reference .values-section */}
      {aboutConfig.pillars.length > 0 ? (
        <section className="bg-cream border-y border-hairline py-20">
          <div className="boutique-container">
            <div className="text-center">
              <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
                Ce qui nous anime
              </span>
              <h2 className="mt-3.5 font-serif text-[40px] font-medium leading-[1.02] text-ink sm:text-[54px]">
                Choisi avec <em>cœur.</em>
              </h2>
            </div>

            <div className="mt-12 grid gap-10 md:grid-cols-3 lg:gap-14">
              {aboutConfig.pillars.map((pillar, idx) => {
                const Icon = pillarIcons[idx % pillarIcons.length];
                return (
                  <article key={pillar.title} className="border-t border-hairline pt-7">
                    <Icon
                      className="h-6 w-6 stroke-[1.4] text-bronze"
                      aria-hidden="true"
                    />
                    <h3 className="mt-4 font-serif text-[28px] font-medium text-ink">
                      {pillar.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-[1.75] text-ink-body">
                      {pillar.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* Story Bottom CTA matching reference .story-cta */}
      <section className="boutique-container flex flex-col items-start justify-between gap-6 py-16 sm:flex-row sm:items-end sm:py-20">
        <div>
          <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
            À vous de découvrir
          </span>
          <h2 className="mt-3 font-serif text-[40px] font-medium leading-[1.02] text-ink sm:text-[54px]">
            Une maison, mille <em>histoires.</em>
          </h2>
        </div>
        <Link
          href="/boutiques"
          className="inline-flex min-h-12 items-center justify-center gap-5 border border-[#d9c5aa] px-7 text-xs font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:border-bronze hover:text-bronze"
        >
          <span>Nos boutiques</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
