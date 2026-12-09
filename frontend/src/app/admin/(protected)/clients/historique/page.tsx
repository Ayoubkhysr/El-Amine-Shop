import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  getAdminCustomerHistory,
  getAdminCustomers,
} from "@/lib/services/admin.service";
import { getPublicSettings } from "@/lib/services/storefront.service";
import { AdminCustomerHistoryManager } from "@/components/admin/AdminCustomerHistoryManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Historique d'achat clients",
};

interface AdminCustomerHistoryPageProps {
  searchParams: Promise<{ customerId?: string }>;
}

export default async function AdminCustomerHistoryPage({
  searchParams,
}: AdminCustomerHistoryPageProps) {
  const { customerId = "" } = await searchParams;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [orders, customers, settings] = await Promise.all([
    getAdminCustomerHistory(
      { customerId: customerId || undefined },
      cookieHeader
    ),
    getAdminCustomers(undefined, cookieHeader),
    getPublicSettings(),
  ]);

  return (
    <AdminCustomerHistoryManager
      initialOrders={orders}
      customers={customers}
      initialCustomerId={customerId}
      currency={settings.currency}
      locale={settings.locale}
    />
  );
}
