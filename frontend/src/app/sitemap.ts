import type { MetadataRoute } from "next";
import { getCatalogProducts, getCategoriesTree } from "@/lib/services/storefront.service";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/produits`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/gammes`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/promotions`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${baseUrl}/boutiques`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/a-propos`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/pages/cgv`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    {
      url: `${baseUrl}/pages/mentions-legales`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    { url: `${baseUrl}/pages/retours`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  try {
    const [categories, productsResult] = await Promise.all([
      getCategoriesTree(),
      getCatalogProducts({ limit: 48, page: 1 }),
    ]);

    const categoryEntries: MetadataRoute.Sitemap = [];
    for (const gamme of categories) {
      categoryEntries.push({
        url: `${baseUrl}/gammes/${gamme.slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.8,
      });
      for (const child of gamme.children ?? []) {
        categoryEntries.push({
          url: `${baseUrl}/categories/${child.slug}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.75,
        });
      }
    }

    const productEntries: MetadataRoute.Sitemap = productsResult.items.map((item) => ({
      url: `${baseUrl}/produits/${item.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticEntries, ...categoryEntries, ...productEntries];
  } catch {
    return staticEntries;
  }
}
