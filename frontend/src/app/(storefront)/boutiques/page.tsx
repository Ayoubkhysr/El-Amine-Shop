import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { getPublicSettings, getStores } from "@/lib/services/storefront.service";
import { InnerHero } from "@/components/layout/InnerHero";
import { StoresLocator } from "@/components/shop/StoresLocator";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nos boutiques",
  description:
    "Localisez la boutique El Amine Shop la plus proche en Tunisie sur notre carte interactive : adresses, horaires et itinéraires.",
};

export default async function BoutiquesPage() {
  const [stores, settings] = await Promise.all([
    getStores().catch(() => []),
    getPublicSettings(),
  ]);

  return (
    <div>
      <InnerHero
        breadcrumbs={[{ label: "Nos boutiques" }]}
        eyebrow="Le plaisir de se rencontrer"
        title={
          <>
            Bienvenue <em>chez nous.</em>
          </>
        }
        description="Retrouvez nos boutiques en Tunisie sur la carte interactive, calculez la distance jusqu'à la plus proche et venez découvrir nos collections en vrai."
      />

      {/* Interactive Leaflet Map + Haversine Nearest Store */}
      <StoresLocator stores={stores} locale={settings.locale} />

      {/* Editorial Boutique Note */}
      <section className="border-t border-hairline bg-cream/60 py-16 sm:py-20">
        <div className="boutique-container flex flex-col items-stretch gap-10 lg:flex-row lg:items-center lg:gap-20">
          <div className="relative h-[280px] sm:h-[380px] w-full lg:w-[46%] shrink-0 overflow-hidden bg-subtle">
            <Image
              src="/boutique-still-life.webp"
              alt="Sélection d'objets et de cadeaux El Amine Shop"
              fill
              sizes="(max-width: 1024px) 100vw, 46vw"
              className="object-cover"
            />
          </div>

          <div className="max-w-[520px]">
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
              Conseils &amp; coffrets sur mesure
            </span>
            <h2 className="mt-3 font-serif text-[36px] font-medium leading-[1.04] text-ink sm:text-[46px]">
              Le charme des <em>rencontres.</em>
            </h2>
            <div className="my-5 h-px w-12 bg-gold-deep" aria-hidden="true" />
            <p className="text-sm leading-[1.8] text-ink-body sm:text-[15px]">
              Rien ne remplace le plaisir de toucher une céramique, de choisir un ruban ou de composer un pack sur place. Notre équipe vous accueille du lundi au samedi dans nos boutiques.
            </p>
            <Link
              href="/produits"
              className="btn-gold-primary mt-7 inline-flex min-h-[50px] items-center justify-center gap-6 px-6 text-xs font-semibold uppercase tracking-[0.08em]"
            >
              <span>Découvrir la sélection</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-cream border-t border-hairline">
        <div className="boutique-container flex flex-wrap items-center justify-center gap-4 py-8 text-sm text-ink-body">
          <Heart className="h-5 w-5 text-bronze shrink-0" aria-hidden="true" />
          <p>
            Une question ou une demande de pack sur mesure ? Écrivez-nous à{" "}
            <a
              href={`mailto:${settings.email}`}
              className="font-semibold text-bronze hover:underline"
            >
              {settings.email}
            </a>{" "}
            ou appelez le{" "}
            <a
              href={`tel:${settings.phone.replace(/\s+/g, "")}`}
              className="font-semibold text-bronze hover:underline"
            >
              {settings.phone}
            </a>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
