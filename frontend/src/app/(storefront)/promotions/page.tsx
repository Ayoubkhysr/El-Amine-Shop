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
  title: "Promotions & Offres",
  description:
    "Profitez des offres spéciales, réductions saisonnières et packs à prix réduit chez El Amine Shop.",
};

export default async function PromotionsPage() {
  const [catalog, categories, settings] = await Promise.all([
    getCatalogProducts({ promo: true, limit: 12 }),
    getCategoriesTree(),
    getPublicSettings(),
  ]);

  return (
    <div>
      <InnerHero
        breadcrumbs={[{ label: "Promotions" }]}
        eyebrow="Les jolies occasions"
        title={
          <>
            De petites envies, <em>à prix doux.</em>
          </>
        }
        description="Retrouvez notre sélection d'articles en promotion et nos packs thématiques à tarif privilégié."
      />

      <CatalogExplorer
        initialData={catalog}
        categories={categories}
        settings={settings}
        lockedPromo
        sectionEyebrow="Nos offres du moment"
        sectionTitle={
          <>
            Nos <em>promotions</em>
          </>
        }
        sectionSubtitle="Prix remisés et offres actives calculés automatiquement."
      />
    </div>
  );
}
