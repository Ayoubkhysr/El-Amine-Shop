import { notFound } from "next/navigation";
import {
  getCatalogProducts,
  getCategoriesTree,
  getCategoryBySlug,
  getPublicSettings,
} from "@/lib/services/storefront.service";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { CatalogExplorer } from "@/components/shop/CatalogExplorer";

export const dynamic = "force-dynamic";

interface GammePageProps {
  params: Promise<{ slug: string }>;
}

export default async function GammeDetailPage({ params }: GammePageProps) {
  const { slug } = await params;

  const [gamme, catalog, categories, settings] = await Promise.all([
    getCategoryBySlug(slug).catch(() => null),
    getCatalogProducts({ gamme: slug, limit: 12 }),
    getCategoriesTree(),
    getPublicSettings(),
  ]);

  if (!gamme) {
    notFound();
  }

  return (
    <div>
      <div className="border-b border-hairline bg-cream">
        <div className="boutique-container">
          <Breadcrumb
            items={[
              { label: "Gammes", href: "/gammes" },
              { label: gamme.name },
            ]}
          />
        </div>
      </div>

      <CatalogExplorer
        initialData={catalog}
        categories={categories}
        settings={settings}
        lockedGammeSlug={gamme.slug}
        useH1
        sectionEyebrow="Sélection de la gamme"
        sectionTitle={
          <>
            Collection <em>{gamme.name}</em>
          </>
        }
        sectionSubtitle={
          gamme.description ??
          "Affinez par sous-catégorie, couleur, matière ou budget."
        }
      />
    </div>
  );
}
