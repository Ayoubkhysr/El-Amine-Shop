import type { Metadata } from "next";
import { getPublicSettings } from "@/lib/services/storefront.service";
import { InnerHero } from "@/components/layout/InnerHero";
import { CheckoutClient } from "@/components/shop/CheckoutClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Validation de commande",
  description:
    "Finalisez votre commande El Amine Shop avec livraison partout en Tunisie et paiement à la réception.",
};

export default async function CheckoutPage() {
  const settings = await getPublicSettings();

  return (
    <div>
      <InnerHero
        breadcrumbs={[
          { label: "Panier", href: "/panier" },
          { label: "Commande" },
        ]}
        eyebrow="Finalisation"
        title={
          <>
            Valider votre <em>commande</em>
          </>
        }
        description="Indiquez votre adresse de livraison en Tunisie. Le règlement s'effectue simplement à la réception de votre colis."
      />
      <CheckoutClient settings={settings} />
    </div>
  );
}
