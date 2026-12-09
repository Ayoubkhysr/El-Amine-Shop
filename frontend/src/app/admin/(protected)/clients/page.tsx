import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getAdminCustomers } from "@/lib/services/admin.service";
import { getPublicSettings } from "@/lib/services/storefront.service";
import { AdminCustomersManager } from "@/components/admin/AdminCustomersManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Liste des clients",
};

export default async function AdminCustomersPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [customers, settings] = await Promise.all([
    getAdminCustomers(undefined, cookieHeader),
    getPublicSettings(),
  ]);

  return (
    <AdminCustomersManager
      initialCustomers={customers}
      currency={settings.currency}
      locale={settings.locale}
    />
  );
}
