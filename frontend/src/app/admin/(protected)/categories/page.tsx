import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getAdminCategories } from "@/lib/services/admin.service";
import { AdminCategoriesManager } from "@/components/admin/AdminCategoriesManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gammes & Catégories",
};

export default async function AdminCategoriesPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const categories = await getAdminCategories(cookieHeader);

  return <AdminCategoriesManager initialCategories={categories} />;
}
