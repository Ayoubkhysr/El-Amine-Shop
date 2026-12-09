import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getAdminPromoCodes } from "@/lib/services/admin.service";
import { getPublicSettings } from "@/lib/services/storefront.service";
import { AdminPromoCodesManager } from "@/components/admin/AdminPromoCodesManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Codes promo",
};

export default async function AdminPromoCodesPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [promos, settings] = await Promise.all([
    getAdminPromoCodes(cookieHeader),
    getPublicSettings(),
  ]);

  return (
    <AdminPromoCodesManager
      initialPromos={promos}
      currency={settings.currency}
      locale={settings.locale}
    />
  );
}
