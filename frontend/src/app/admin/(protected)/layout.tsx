import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  getAdminMe,
  getAdminPendingOrdersCount,
  getAdminStockAlertsCount,
} from "@/lib/services/admin.service";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminToastProvider } from "@/components/admin/AdminToast";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const adminUser = await getAdminMe(cookieHeader).catch(() => null);
  if (!adminUser) {
    redirect("/admin/login");
  }

  const [pending, stockAlerts] = await Promise.all([
    getAdminPendingOrdersCount(cookieHeader).catch(() => ({ pendingCount: 0 })),
    getAdminStockAlertsCount(cookieHeader).catch(() => ({
      alertsCount: 0,
      outOfStockCount: 0,
    })),
  ]);

  return (
    <AdminToastProvider>
      <AdminShell
        user={adminUser}
        initialPendingOrders={pending.pendingCount}
        initialStockAlerts={stockAlerts.alertsCount}
      >
        {children}
      </AdminShell>
    </AdminToastProvider>
  );
}
