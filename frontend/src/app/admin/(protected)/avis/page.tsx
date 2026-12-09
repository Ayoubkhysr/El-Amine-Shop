import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  getAdminProducts,
  getAdminReviews,
} from "@/lib/services/admin.service";
import { getPublicSettings } from "@/lib/services/storefront.service";
import { AdminReviewsManager } from "@/components/admin/AdminReviewsManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Avis clients",
};

export default async function AdminReviewsPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [reviews, products, settings] = await Promise.all([
    getAdminReviews(cookieHeader),
    getAdminProducts({ limit: 100 }, cookieHeader),
    getPublicSettings(),
  ]);

  return (
    <AdminReviewsManager
      initialReviews={reviews}
      products={products.items}
      locale={settings.locale}
    />
  );
}
