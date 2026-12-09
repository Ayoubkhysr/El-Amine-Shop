import { getHomeData } from "@/lib/services/storefront.service";
import { HomeSections } from "@/components/shop/HomeSections";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getHomeData();
  return <HomeSections data={data} />;
}
