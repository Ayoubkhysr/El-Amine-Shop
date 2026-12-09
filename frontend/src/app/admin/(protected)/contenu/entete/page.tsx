import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getAdminSettings } from "@/lib/services/admin.service";
import { AdminHeaderCmsManager } from "@/components/admin/AdminHeaderCmsManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "En-tête & barre d'annonces",
};

export default async function AdminHeaderCmsPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const settings = await getAdminSettings(cookieHeader);
  return <AdminHeaderCmsManager initialSettings={settings} />;
}
