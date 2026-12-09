import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getProductBySlug,
  getPublicSettings,
} from "@/lib/services/storefront.service";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { ProductDetailClient } from "@/components/shop/ProductDetailClient";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getProductBySlug(slug).catch(() => null);
  if (!detail) {
    return { title: "Produit introuvable" };
  }
  return {
    title: detail.product.name,
    description: detail.product.shortDescription,
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;

  const [detail, settings] = await Promise.all([
    getProductBySlug(slug).catch(() => null),
    getPublicSettings(),
  ]);

  if (!detail) {
    notFound();
  }

  const { product } = detail;
  const breadcrumbItems = [
    ...(product.category.parent
      ? [
          {
            label: product.category.parent.name,
            href: `/gammes/${product.category.parent.slug}`,
          },
        ]
      : []),
    { label: product.category.name, href: `/categories/${product.category.slug}` },
    { label: product.name },
  ];

  return (
    <div>
      <div className="border-b border-hairline bg-cream">
        <div className="boutique-container">
          <Breadcrumb items={breadcrumbItems} />
        </div>
      </div>

      <ProductDetailClient detail={detail} settings={settings} />
    </div>
  );
}
