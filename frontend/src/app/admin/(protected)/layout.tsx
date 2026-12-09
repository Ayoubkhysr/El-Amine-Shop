import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  getAdminMe,
  getAdminPendingOrdersCount,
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

  const pending = await getAdminPendingOrdersCount(cookieHeader).catch(() => ({
    pendingCount: 0,
  }));

  return (
    <AdminToastProvider>
      <AdminShell user={adminUser} initialPendingOrders={pending.pendingCount}>
        {children}
      </AdminShell>
    </AdminToastProvider>
  );
}
