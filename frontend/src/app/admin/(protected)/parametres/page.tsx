import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  getAdminDeliveryZones,
  getAdminSettings,
  getAdminStores,
} from "@/lib/services/admin.service";
import { AdminSettingsManager } from "@/components/admin/AdminSettingsManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Paramètres & points de vente",
};

export default async function AdminSettingsPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [settings, zones, stores] = await Promise.all([
    getAdminSettings(cookieHeader),
    getAdminDeliveryZones(cookieHeader),
    getAdminStores(cookieHeader),
  ]);

  return (
    <AdminSettingsManager
      initialSettings={settings}
      initialZones={zones}
      initialStores={stores}
    />
  );
}
