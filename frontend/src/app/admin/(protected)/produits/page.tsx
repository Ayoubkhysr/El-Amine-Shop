import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  getAdminCategories,
  getAdminProducts,
} from "@/lib/services/admin.service";
import { getPublicSettings } from "@/lib/services/storefront.service";
import { AdminProductsManager } from "@/components/admin/AdminProductsManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gestion des produits",
};

interface AdminProductsPageProps {
  searchParams: Promise<{ stockStatus?: string }>;
}

export default async function AdminProductsPage({
  searchParams,
}: AdminProductsPageProps) {
  const sp = await searchParams;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const stockStatus =
    sp.stockStatus === "low" || sp.stockStatus === "out" || sp.stockStatus === "in"
      ? sp.stockStatus
      : "all";

  const [products, categories, settings] = await Promise.all([
    getAdminProducts({ stockStatus, limit: 15 }, cookieHeader),
    getAdminCategories(cookieHeader),
    getPublicSettings(),
  ]);

  return (
    <AdminProductsManager
      initialData={products}
      categories={categories}
      currency={settings.currency}
      locale={settings.locale}
      initialStockStatus={stockStatus}
    />
  );
}
