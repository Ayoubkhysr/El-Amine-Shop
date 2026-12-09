import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  getAdminSettings,
  getAdminStaticPages,
} from "@/lib/services/admin.service";
import { AdminPagesCmsManager } from "@/components/admin/AdminPagesCmsManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pages statiques & À propos",
};

export default async function AdminPagesCmsPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [pages, settings] = await Promise.all([
    getAdminStaticPages(cookieHeader),
    getAdminSettings(cookieHeader),
  ]);

  return <AdminPagesCmsManager initialPages={pages} initialSettings={settings} />;
}
