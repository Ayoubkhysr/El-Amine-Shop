import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getAdminBanners, getAdminSettings } from "@/lib/services/admin.service";
import { AdminBannersManager } from "@/components/admin/AdminBannersManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bannières / Slider",
};

export default async function AdminBannersPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const [banners, settings] = await Promise.all([
    getAdminBanners(cookieHeader),
    getAdminSettings(cookieHeader),
  ]);
  return (
    <AdminBannersManager
      initialBanners={banners}
      initialPromoBanner={settings.promoBannerConfig}
    />
  );
}
