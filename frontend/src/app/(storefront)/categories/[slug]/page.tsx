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

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CategoryDetailPage({ params }: CategoryPageProps) {
  const { slug } = await params;

  const [category, catalog, categories, settings] = await Promise.all([
    getCategoryBySlug(slug).catch(() => null),
    getCatalogProducts({ category: slug, limit: 12 }),
    getCategoriesTree(),
    getPublicSettings(),
  ]);

  if (!category) {
    notFound();
  }

  const breadcrumbs = category.parent
    ? [
        { label: "Gammes", href: "/gammes" },
        { label: category.parent.name, href: `/gammes/${category.parent.slug}` },
        { label: category.name },
      ]
    : [
        { label: "Gammes", href: "/gammes" },
        { label: category.name },
      ];

  return (
    <div>
      <div className="border-b border-hairline bg-cream">
        <div className="boutique-container">
          <Breadcrumb items={breadcrumbs} />
        </div>
      </div>

      <CatalogExplorer
        initialData={catalog}
        categories={categories}
        settings={settings}
        lockedGammeSlug={category.parent?.slug}
        lockedCategorySlug={category.slug}
        useH1
        sectionEyebrow={category.parent ? category.parent.name : "Catégorie"}
        sectionTitle={
          <>
            Sélection <em>{category.name}</em>
          </>
        }
        sectionSubtitle={category.description ?? undefined}
      />
    </div>
  );
}
