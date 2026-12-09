"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import type { CartItem, PublicSiteSettingsDTO } from "@alamine/shared";
import { getCartLineKey, useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";

interface CartPageClientProps {
  settings: PublicSiteSettingsDTO;
}

export function CartPageClient({ settings }: CartPageClientProps) {
  const { items, subtotal, itemCount, isHydrated, addItem, updateQuantity, removeItem } =
    useCart();
  const [lastRemoved, setLastRemoved] = useState<CartItem | null>(null);

  const freeThreshold = settings.freeShippingThreshold;
  const remaining = Math.max(0, freeThreshold - subtotal);
  const progress =
    freeThreshold > 0 ? Math.min(100, Math.round((subtotal / freeThreshold) * 100)) : 100;

  function handleRemoveWithUndo(item: CartItem) {
    setLastRemoved(item);
    removeItem(item.productId, item.variantId);
  }

  function handleUndoRemove() {
    if (!lastRemoved) return;
    const { quantity, ...rest } = lastRemoved;
    addItem(rest, quantity);
    setLastRemoved(null);
  }

  if (!isHydrated) {
    return (
      <section className="boutique-container py-16">
        <div className="h-56 animate-pulse bg-cream border border-hairline" />
      </section>
    );
  }

  return (
    <section className="boutique-container py-14 sm:py-20">
      {/* Undo Removal Notice */}
      {lastRemoved ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-hairline bg-cream px-5 py-4 text-sm text-ink"
        >
          <span>
            « <strong>{lastRemoved.name}</strong> » a été retiré de votre panier.
          </span>
          <button
            type="button"
            onClick={handleUndoRemove}
            className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-bronze hover:underline underline-offset-4 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Annuler</span>
          </button>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center border border-hairline bg-cream/60 px-6 py-20 text-center">
          <ShoppingBag className="h-10 w-10 stroke-[1.3] text-bronze" aria-hidden="true" />
          <h2 className="mt-5 font-serif text-3xl font-medium text-ink sm:text-4xl">
            Votre panier est vide
          </h2>
          <p className="mt-3 max-w-md text-sm text-ink-body">
            Découvrez nos pièces pour la maison, la cuisine nomade, les cadeaux personnalisés et nos packs thématiques.
          </p>
          <Link
            href="/produits"
            className="btn-gold-primary mt-8 inline-flex min-h-12 items-center gap-5 px-7 text-xs font-semibold uppercase tracking-[0.12em]"
          >
            <span>Explorer la boutique</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Cart Items */}
          <div className="lg:col-span-8">
            {/* Free shipping progress */}
            {freeThreshold > 0 ? (
              <div className="mb-8 border border-hairline bg-cream p-5 text-xs font-medium text-bronze">
                <div className="flex items-center gap-2.5">
                  <Truck className="h-4.5 w-4.5 shrink-0 text-bronze" aria-hidden="true" />
                  {remaining > 0 ? (
                    <span>
                      Plus que{" "}
                      <strong className="font-semibold tabular-nums text-ink">
                        {formatPrice(remaining, settings.currency, settings.locale)}
                      </strong>{" "}
                      pour profiter de la livraison offerte partout en Tunisie.
                    </span>
                  ) : (
                    <span className="font-semibold text-success">
                      Livraison offerte débloquée pour votre commande !
                    </span>
                  )}
                </div>
                <div
                  className="mt-3 h-1 w-full bg-hairline overflow-hidden"
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progression vers la livraison offerte"
                >
                  <div
                    className="h-full bg-gold-deep transition-transform duration-300 origin-left"
                    style={{ transform: `scaleX(${progress / 100})` }}
                  />
                </div>
              </div>
            ) : null}

            <div className="border-t border-hairline">
              {items.map((item) => {
                const lineKey = getCartLineKey(item.productId, item.variantId);
                return (
                  <article
                    key={lineKey}
                    className="flex flex-col gap-5 border-b border-hairline py-6 sm:flex-row sm:items-center"
                  >
                    <Link
                      href={`/produits/${item.slug}`}
                      className="relative h-28 w-24 shrink-0 overflow-hidden bg-subtle"
                    >
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : null}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="font-serif text-2xl font-medium leading-snug text-ink">
                            <Link
                              href={`/produits/${item.slug}`}
                              className="hover:text-bronze transition-colors"
                            >
                              {item.name}
                            </Link>
                          </h2>
                          {item.variantLabel ? (
                            <p className="mt-1 text-xs text-ink-muted">
                              Option : {item.variantLabel}
                            </p>
                          ) : null}
                          <p className="mt-1 text-xs text-ink-muted">Réf. : {item.sku}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveWithUndo(item)}
                          aria-label={`Retirer ${item.name} du panier`}
                          className="inline-flex h-11 w-11 -me-2 -mt-1 shrink-0 items-center justify-center text-ink-muted hover:text-danger transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4.5 w-4.5" />
                        </button>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="inline-flex items-center border border-hairline">
                          <button
                            type="button"
                            onClick={() =>
                              item.quantity <= 1
                                ? handleRemoveWithUndo(item)
                                : updateQuantity(
                                    item.productId,
                                    item.quantity - 1,
                                    item.variantId
                                  )
                            }
                            aria-label={`Diminuer la quantité de ${item.name}`}
                            className="inline-flex h-11 w-11 items-center justify-center text-ink hover:bg-cream cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-10 text-center text-sm font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.maxStock}
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.quantity + 1,
                                item.variantId
                              )
                            }
                            aria-label={`Augmenter la quantité de ${item.name}`}
                            className="inline-flex h-11 w-11 items-center justify-center text-ink hover:bg-cream disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="text-end">
                          <strong className="block text-base font-semibold tabular-nums text-ink">
                            {formatPrice(
                              item.price * item.quantity,
                              settings.currency,
                              settings.locale
                            )}
                          </strong>
                          {item.quantity > 1 ? (
                            <span className="text-xs tabular-nums text-ink-muted">
                              {formatPrice(item.price, settings.currency, settings.locale)} / unité
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="mt-6">
              <Link
                href="/produits"
                className="inline-flex min-h-11 items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-bronze hover:underline underline-offset-4"
              >
                <span>Continuer mes achats</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <aside className="lg:col-span-4">
            <div className="border border-hairline bg-cream p-6 sm:p-8 lg:sticky lg:top-28">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
                Récapitulatif
              </span>
              <h2 className="mt-2 font-serif text-3xl font-medium text-ink">
                Votre commande
              </h2>

              <dl className="mt-6 space-y-3 border-y border-hairline py-5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-ink-body">
                    Sous-total ({itemCount} {itemCount > 1 ? "articles" : "article"})
                  </dt>
                  <dd className="font-semibold tabular-nums text-ink">
                    {formatPrice(subtotal, settings.currency, settings.locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-ink-body">Livraison estimée</dt>
                  <dd className="font-medium text-ink">
                    {remaining === 0
                      ? "Offerte"
                      : `À partir de ${formatPrice(settings.defaultShippingFee, settings.currency, settings.locale)}`}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-xs leading-relaxed text-ink-muted">
                Vous pourrez saisir votre code promo et choisir votre gouvernorat de livraison à l&apos;étape suivante.
              </p>

              <Link
                href="/commande"
                className="btn-gold-primary mt-6 flex min-h-12 w-full items-center justify-center gap-4 px-6 text-xs font-semibold uppercase tracking-[0.12em]"
              >
                <span>Passer la commande</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
