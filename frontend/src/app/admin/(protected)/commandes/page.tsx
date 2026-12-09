import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getAdminOrders } from "@/lib/services/admin.service";
import { getPublicSettings } from "@/lib/services/storefront.service";
import { AdminOrdersManager } from "@/components/admin/AdminOrdersManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gestion des commandes",
};

interface AdminOrdersPageProps {
  searchParams: Promise<{ statut?: string }>;
}

export default async function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  const { statut = "" } = await searchParams;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [orders, settings] = await Promise.all([
    getAdminOrders({ statut: statut || "all", limit: 30 }, cookieHeader),
    getPublicSettings(),
  ]);

  return (
    <AdminOrdersManager
      initialData={orders}
      activeStatut={statut}
      locale={settings.locale}
    />
  );
}
