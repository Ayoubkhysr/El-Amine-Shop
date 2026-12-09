import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  getAdminCategories,
  getAdminCategoryOffers,
} from "@/lib/services/admin.service";
import { getPublicSettings } from "@/lib/services/storefront.service";
import { AdminCategoryOffersManager } from "@/components/admin/AdminCategoryOffersManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Offres & réductions",
};

export default async function AdminCategoryOffersPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [offers, categories, settings] = await Promise.all([
    getAdminCategoryOffers(cookieHeader),
    getAdminCategories(cookieHeader),
    getPublicSettings(),
  ]);

  return (
    <AdminCategoryOffersManager
      initialOffers={offers}
      categories={categories}
      currency={settings.currency}
      locale={settings.locale}
    />
  );
}
