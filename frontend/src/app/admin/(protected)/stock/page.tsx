import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getAdminProducts } from "@/lib/services/admin.service";
import { AdminStockManager } from "@/components/admin/AdminStockManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Stock & alertes de rupture",
};

export default async function AdminStockPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const products = await getAdminProducts(
    { limit: 100, sort: "stock_asc" },
    cookieHeader
  );

  return <AdminStockManager initialProducts={products.items} />;
}
