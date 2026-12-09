import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getAdminSalesReport } from "@/lib/services/admin.service";
import { AdminSalesReportClient } from "@/components/admin/AdminSalesReportClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ventes par période",
};

export default async function AdminSalesReportPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const report = await getAdminSalesReport(undefined, cookieHeader);
  return <AdminSalesReportClient initialReport={report} />;
}
