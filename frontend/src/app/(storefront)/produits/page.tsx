import type { Metadata } from "next";
import {
  getCatalogProducts,
  getCategoriesTree,
  getPublicSettings,
} from "@/lib/services/storefront.service";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { CatalogExplorer } from "@/components/shop/CatalogExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tous nos produits",
  description:
    "Découvrez tous les articles El Amine Shop : cuisine nomade, décoration maison, cadeaux, enfants et packs thématiques.",
};

interface ProductsPageProps {
  searchParams: Promise<{
    promo?: string;
    gamme?: string;
    category?: string;
    search?: string;
    q?: string;
  }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const sp = await searchParams;
  const isPromo = sp.promo === "true";
  const initialSearch = sp.search || sp.q || "";

  const [catalog, categories, settings] = await Promise.all([
    getCatalogProducts({
      promo: isPromo || undefined,
      gamme: sp.gamme || undefined,
      category: sp.category || undefined,
      search: initialSearch || undefined,
      limit: 12,
    }),
    getCategoriesTree(),
    getPublicSettings(),
  ]);

  return (
    <div>
      <div className="border-b border-hairline bg-cream">
        <div className="boutique-container">
          <Breadcrumb items={[{ label: isPromo ? "Promotions" : "Produits" }]} />
        </div>
      </div>

      <CatalogExplorer
        initialData={catalog}
        categories={categories}
        settings={settings}
        lockedPromo={isPromo}
        initialSearch={initialSearch}
        useH1
        sectionEyebrow={isPromo ? "Nos offres du moment" : "À découvrir"}
        sectionTitle={
          isPromo ? (
            <>
              Nos <em>promotions</em>
            </>
          ) : (
            <>
              Tous nos <em>produits</em>
            </>
          )
        }
        sectionSubtitle="Filtrez par gamme, couleur, matière, âge, occasion ou fourchette de prix."
      />
    </div>
  );
}
