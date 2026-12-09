import type { Metadata } from "next";
import {
  getCatalogProducts,
  getCategoriesTree,
  getPublicSettings,
} from "@/lib/services/storefront.service";
import { InnerHero } from "@/components/layout/InnerHero";
import { CatalogExplorer } from "@/components/shop/CatalogExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Recherche",
  description: "Recherchez un article ou un pack dans la boutique El Amine Shop.",
};

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "" } = await searchParams;
  const query = q.trim();

  const [catalog, categories, settings] = await Promise.all([
    getCatalogProducts({ search: query || undefined, limit: 12 }),
    getCategoriesTree(),
    getPublicSettings(),
  ]);

  return (
    <div>
      <InnerHero
        breadcrumbs={[{ label: "Recherche" }]}
        eyebrow="Recherche boutique"
        title={
          query ? (
            <>
              Résultats pour <em>« {query} »</em>
            </>
          ) : (
            <>
              Rechercher dans <em>la boutique</em>
            </>
          )
        }
        description={
          query
            ? `${catalog.pagination.total} ${
                catalog.pagination.total <= 1 ? "article trouvé" : "articles trouvés"
              } correspondant à votre recherche.`
            : "Utilisez la barre de recherche ou les filtres ci-dessous pour explorer notre sélection."
        }
      />

      <CatalogExplorer
        initialData={catalog}
        categories={categories}
        settings={settings}
        initialSearch={query}
        sectionEyebrow="Catalogue"
        sectionTitle={
          query ? (
            <>
              Articles <em>trouvés</em>
            </>
          ) : (
            <>
              Toute la <em>sélection</em>
            </>
          )
        }
      />
    </div>
  );
}
