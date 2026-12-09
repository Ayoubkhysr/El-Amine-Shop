import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Phone,
  Truck,
  Wallet,
} from "lucide-react";
import { getOrderConfirmation } from "@/lib/services/orders.service";
import { getPublicSettings } from "@/lib/services/storefront.service";
import { InnerHero } from "@/components/layout/InnerHero";
import { formatDate, formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Confirmation de commande",
  description: "Récapitulatif et numéro de suivi de votre commande El Amine Shop.",
};

interface OrderConfirmationPageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: OrderConfirmationPageProps) {
  const { orderNumber } = await params;
  const { token } = await searchParams;

  const settings = await getPublicSettings();

  const order =
    token && token.length > 10
      ? await getOrderConfirmation(orderNumber, token).catch(() => null)
      : null;

  if (!order) {
    return (
      <div>
        <InnerHero
          breadcrumbs={[{ label: "Confirmation" }]}
          eyebrow="Suivi de commande"
          title={
            <>
              Commande <em>introuvable</em>
            </>
          }
          description="Ce lien de confirmation est incomplet ou expiré."
        />
        <section className="boutique-container py-16">
          <div className="max-w-xl border border-hairline bg-cream p-8">
            <div className="flex items-start gap-3 text-bronze">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="text-sm text-ink-body space-y-2">
                <p>
                  Pour protéger vos données personnelles, le récapitulatif de commande n&apos;est accessible qu&apos;avec son lien de confirmation sécurisé.
                </p>
                <p>
                  Besoin d&apos;aide ? Contactez notre équipe au{" "}
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                    className="font-semibold text-bronze hover:underline"
                  >
                    {settings.phone}
                  </a>
                  .
                </p>
              </div>
            </div>
            <Link
              href="/produits"
              className="btn-gold-primary mt-6 inline-flex min-h-12 items-center gap-4 px-6 text-xs font-semibold uppercase tracking-[0.12em]"
            >
              <span>Retour à la boutique</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div>
      <InnerHero
        breadcrumbs={[
          { label: "Commande" },
          { label: order.orderNumber },
        ]}
        eyebrow="Merci pour votre confiance"
        title={
          <>
            Votre commande est <em>confirmée.</em>
          </>
        }
        description={`Enregistrée le ${formatDate(order.createdAt, settings.locale)}. Notre équipe prépare déjà votre colis avec soin.`}
      />

      <section className="boutique-container py-14 sm:py-20">
        {/* Highlight Order Number Banner */}
        <div className="mb-10 flex flex-col justify-between gap-5 border border-bronze/40 bg-cream p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex items-start gap-4">
            <CheckCircle2
              className="mt-0.5 h-7 w-7 shrink-0 text-success"
              aria-hidden="true"
            />
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
                Numéro de commande
              </span>
              <p className="mt-1 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                {order.orderNumber}
              </p>
            </div>
          </div>

          <div className="text-sm text-ink-body">
            <p className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-bronze" aria-hidden="true" />
              <span>
                Délai estimé :{" "}
                <strong className="text-ink">{order.estimatedDays ?? "24-72h"}</strong>
              </span>
            </p>
            <p className="mt-1.5 flex items-center gap-2">
              <Wallet className="h-4 w-4 text-bronze" aria-hidden="true" />
              <span>Paiement en espèces à la livraison</span>
            </p>
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Items Recap */}
          <div className="lg:col-span-7">
            <h2 className="font-serif text-3xl font-medium text-ink">
              Détail de votre commande
            </h2>
            <ul className="mt-6 divide-y divide-hairline border-y border-hairline">
              {order.items.map((item) => (
                <li key={item.id} className="flex gap-4 py-5">
                  <div className="relative h-22 w-18 shrink-0 overflow-hidden bg-subtle">
                    {item.productImage ? (
                      <Image
                        src={item.productImage}
                        alt={item.productName}
                        fill
                        sizes="72px"
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-xl font-medium text-ink">
                      {item.productName}
                    </p>
                    {item.variantLabel ? (
                      <p className="mt-0.5 text-xs text-ink-muted">
                        Option : {item.variantLabel}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-ink-muted">
                      Réf. : {item.productSku} • Qté : {item.quantity}
                    </p>
                  </div>
                  <strong className="shrink-0 text-sm font-semibold tabular-nums text-ink">
                    {formatPrice(item.lineTotal, order.currency, settings.locale)}
                  </strong>
                </li>
              ))}
            </ul>

            {/* Totals */}
            <dl className="mt-6 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-body">Sous-total</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {formatPrice(order.subtotal, order.currency, settings.locale)}
                </dd>
              </div>
              {order.discountAmount > 0 ? (
                <div className="flex justify-between text-success">
                  <dt>
                    Remise{order.promoCodeSnapshot ? ` (${order.promoCodeSnapshot})` : ""}
                  </dt>
                  <dd className="font-semibold tabular-nums">
                    -{formatPrice(order.discountAmount, order.currency, settings.locale)}
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-ink-body">Frais de livraison</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {order.shippingCost === 0 ? (
                    <span className="font-semibold text-success">Offerte</span>
                  ) : (
                    formatPrice(order.shippingCost, order.currency, settings.locale)
                  )}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-hairline pt-4">
                <dt className="font-serif text-2xl font-medium text-ink">
                  Total à régler à la livraison
                </dt>
                <dd className="font-serif text-3xl font-semibold tabular-nums text-ink">
                  {formatPrice(order.total, order.currency, settings.locale)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Delivery Details Sidebar */}
          <aside className="lg:col-span-5 space-y-6">
            <div className="border border-hairline bg-cream p-6 sm:p-7">
              <h2 className="font-serif text-2xl font-medium text-ink">
                Coordonnées de livraison
              </h2>
              <div className="mt-5 space-y-3 text-sm text-ink-body">
                <p className="font-semibold text-ink">{order.shippingName}</p>
                <p className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-bronze"
                    aria-hidden="true"
                  />
                  <span>
                    {order.shippingAddress}
                    <br />
                    {order.shippingCity}, {order.shippingGovernorate}
                  </span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />
                  <span>{order.shippingPhone}</span>
                </p>
                {order.shippingEmail ? (
                  <p className="text-xs text-ink-muted">{order.shippingEmail}</p>
                ) : null}
                {order.notes ? (
                  <div className="mt-4 border-t border-hairline pt-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-bronze">
                      Votre note
                    </p>
                    <p className="mt-1 text-sm text-ink">{order.notes}</p>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Link
                href="/produits"
                className="btn-gold-primary flex min-h-12 w-full items-center justify-center gap-4 px-6 text-xs font-semibold uppercase tracking-[0.12em]"
              >
                <span>Continuer mes achats</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/boutiques"
                className="flex min-h-12 w-full items-center justify-center gap-4 border border-[#d9c5aa] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-ink hover:border-bronze hover:text-bronze transition-colors"
              >
                <span>Voir nos boutiques</span>
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
