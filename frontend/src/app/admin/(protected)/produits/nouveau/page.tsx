import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  getAdminCategories,
  getAdminProducts,
} from "@/lib/services/admin.service";
import { AdminNewProductClient } from "@/components/admin/AdminNewProductClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ajouter un produit",
};

export default async function AdminNewProductPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [categories, products] = await Promise.all([
    getAdminCategories(cookieHeader),
    getAdminProducts({ limit: 100 }, cookieHeader),
  ]);

  return (
    <AdminNewProductClient
      categories={categories}
      existingProducts={products.items}
    />
  );
}
