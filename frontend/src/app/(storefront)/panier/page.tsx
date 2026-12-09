import type { Metadata } from "next";
import { getPublicSettings } from "@/lib/services/storefront.service";
import { InnerHero } from "@/components/layout/InnerHero";
import { CartPageClient } from "@/components/shop/CartPageClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Votre panier",
  description: "Consultez et ajustez votre sélection El Amine Shop avant de finaliser votre commande.",
};

export default async function CartPage() {
  const settings = await getPublicSettings();

  return (
    <div>
      <InnerHero
        breadcrumbs={[{ label: "Panier" }]}
        eyebrow="Vos jolies trouvailles"
        title={
          <>
            Votre <em>panier</em>
          </>
        }
        description="Vérifiez vos articles et profitez de la livraison offerte partout en Tunisie dès 150 TND d'achat."
      />
      <CartPageClient settings={settings} />
    </div>
  );
}
