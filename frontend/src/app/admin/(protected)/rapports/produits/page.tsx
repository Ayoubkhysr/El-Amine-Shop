import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getAdminTopProductsReport } from "@/lib/services/admin.service";
import { AdminTopProductsClient } from "@/components/admin/AdminTopProductsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Produits les plus vendus",
};

export default async function AdminTopProductsPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const report = await getAdminTopProductsReport(cookieHeader);
  return <AdminTopProductsClient report={report} />;
}
