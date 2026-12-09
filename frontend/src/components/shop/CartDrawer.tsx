"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { getCartLineKey, useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";

interface CartDrawerProps {
  currency: string;
  locale: string;
  freeShippingThreshold: number;
}

export function CartDrawer({
  currency,
  locale,
  freeShippingThreshold,
}: CartDrawerProps) {
  const { items, isOpen, closeCart, subtotal, itemCount, updateQuantity, removeItem } =
    useCart();

  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPercent =
    freeShippingThreshold > 0
      ? Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100))
      : 100;

  return (
    <Sheet open={isOpen} onOpenChange={(open) => (!open ? closeCart() : undefined)}>
      <SheetContent
        side="end"
        className="w-full max-w-[440px] rounded-none border-s border-hairline bg-surface p-6 sm:p-8"
      >
        <div className="pe-10">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
            Vos jolies trouvailles
          </span>
          <SheetTitle className="mt-2 font-serif text-[36px] font-medium leading-none text-ink">
            Votre panier
          </SheetTitle>
          <SheetDescription className="sr-only">
            {itemCount === 0
              ? "Votre panier est actuellement vide."
              : `${itemCount} articles dans votre panier`}
          </SheetDescription>
        </div>

        {/* Free shipping progress box matching reference cream card */}
        {freeShippingThreshold > 0 ? (
          <div className="mt-6 bg-cream p-4 text-xs font-medium text-bronze">
            <p>
              {remainingForFreeShipping > 0 ? (
                <>
                  Plus que{" "}
                  <strong className="font-semibold tabular-nums text-ink">
                    {formatPrice(remainingForFreeShipping, currency, locale)}
                  </strong>{" "}
                  pour la livraison offerte
                </>
              ) : (
                <span className="font-semibold text-success">
                  Vous profitez de la livraison offerte !
                </span>
              )}
            </p>
            <div
              className="mt-3 h-1 w-full overflow-hidden bg-hairline"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progression vers la livraison offerte"
            >
              <div
                className="h-full bg-gold-deep transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${progressPercent / 100})` }}
              />
            </div>
          </div>
        ) : null}

        {/* Items list */}
        <div className="mt-4 flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-12 text-center text-bronze">
              <ShoppingBag className="h-8 w-8 stroke-[1.4]" aria-hidden="true" />
              <p className="text-sm text-ink-body">Votre panier est encore vide.</p>
              <Link
                href="/produits"
                onClick={closeCart}
                className="inline-flex min-h-11 items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-bronze hover:underline underline-offset-4"
              >
                <span>Découvrir nos produits</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-hairline">
              {items.map((item) => {
                const lineKey = getCartLineKey(item.productId, item.variantId);
                return (
                  <li key={lineKey} className="flex gap-4 py-5">
                    <Link
                      href={`/produits/${item.slug}`}
                      onClick={closeCart}
                      className="relative h-25 w-22 shrink-0 overflow-hidden bg-subtle"
                    >
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="88px"
                          className="object-cover"
                        />
                      ) : null}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/produits/${item.slug}`}
                            onClick={closeCart}
                            className="line-clamp-2 font-serif text-xl font-medium leading-snug text-ink hover:text-bronze"
                          >
                            {item.name}
                          </Link>
                          {item.variantLabel ? (
                            <p className="mt-0.5 text-xs text-ink-muted">{item.variantLabel}</p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.variantId)}
                          aria-label={`Retirer ${item.name} du panier`}
                          className="inline-flex h-11 w-11 -me-2 -mt-2 shrink-0 items-center justify-center text-ink-muted hover:text-danger transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="mt-1.5 text-xs font-semibold tabular-nums text-ink">
                        {formatPrice(item.price, currency, locale)}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center border border-hairline">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.productId, item.quantity - 1, item.variantId)
                            }
                            aria-label={`Retirer un exemplaire de ${item.name}`}
                            className="inline-flex h-11 w-11 items-center justify-center text-ink hover:bg-cream cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-7 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.maxStock}
                            onClick={() =>
                              updateQuantity(item.productId, item.quantity + 1, item.variantId)
                            }
                            aria-label={`Ajouter un exemplaire de ${item.name}`}
                            className="inline-flex h-11 w-11 items-center justify-center text-ink hover:bg-cream disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <strong className="text-sm font-semibold tabular-nums text-ink">
                          {formatPrice(item.price * item.quantity, currency, locale)}
                        </strong>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Bottom summary & CTA */}
        <div className="border-t border-hairline pt-5">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-ink-body">Sous-total</span>
            <strong className="font-serif text-2xl font-medium tabular-nums text-ink">
              {formatPrice(subtotal, currency, locale)}
            </strong>
          </div>
          <p className="mt-2 text-xs text-ink-muted">
            Frais de livraison calculés à l&apos;étape de commande.
          </p>
          {items.length > 0 ? (
            <Link
              href="/commande"
              onClick={closeCart}
              className="btn-gold-primary mt-5 flex min-h-12 w-full items-center justify-center gap-4 px-6 text-xs font-semibold uppercase tracking-[0.12em]"
            >
              <span>Commander</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <Link
              href="/produits"
              onClick={closeCart}
              className="btn-gold-primary mt-5 flex min-h-12 w-full items-center justify-center gap-4 px-6 text-xs font-semibold uppercase tracking-[0.12em]"
            >
              <span>Voir la boutique</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
