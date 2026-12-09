"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  Gift,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import type { ProductDetailDTO, PublicSiteSettingsDTO } from "@alamine/shared";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";
import { ProductCard } from "./ProductCard";
import { cn } from "@/lib/utils";

interface ProductDetailClientProps {
  detail: ProductDetailDTO;
  settings: PublicSiteSettingsDTO;
}

export function ProductDetailClient({ detail, settings }: ProductDetailClientProps) {
  const { product, relatedProducts, reviews } = detail;
  const { addItem, openCart } = useCart();

  const initialVariant =
    product.variants.find((v) => v.inStock) ?? product.variants[0] ?? null;

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    initialVariant?.id ?? null
  );
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? null;

  const activePrice = selectedVariant
    ? selectedVariant.effectivePrice
    : product.effectivePrice;
  const activeStock = selectedVariant
    ? selectedVariant.stock
    : product.availableStock;
  const activeSku = selectedVariant ? selectedVariant.sku : product.sku;
  const inStock = activeStock > 0;
  const isLowStock = inStock && activeStock <= product.lowStockThreshold;

  const gallery = product.images.length > 0 ? product.images : [];
  const activeImage = gallery[activeImageIdx] ?? gallery[0] ?? null;

  function handleAddToCart() {
    if (!inStock) return;
    addItem(
      {
        productId: product.id,
        variantId: selectedVariant?.id ?? null,
        variantLabel: selectedVariant?.label ?? null,
        slug: product.slug,
        name: product.name,
        sku: activeSku,
        price: activePrice,
        originalPrice: product.originalPrice,
        imageUrl: selectedVariant?.imageUrl ?? activeImage?.url ?? null,
        maxStock: activeStock,
        isPack: product.isPack,
      },
      quantity
    );
    setJustAdded(true);
    openCart();
    window.setTimeout(() => setJustAdded(false), 1800);
  }

  return (
    <div>
      {/* Main Product Section */}
      <section className="boutique-container py-10 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left: Gallery with Zoom */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-subtle border border-hairline">
              {activeImage ? (
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Agrandir l'image du produit"
                  className="group relative block h-full w-full cursor-zoom-in"
                >
                  <Image
                    src={activeImage.url}
                    alt={activeImage.altText || product.name}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute bottom-4 end-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface/95 text-ink shadow-xs">
                    <ZoomIn className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                </button>
              ) : null}

              {product.discountPercent ? (
                <span className="pointer-events-none absolute top-4 start-4 bg-surface px-3 py-1.5 text-xs font-semibold text-bronze">
                  -{product.discountPercent}%
                </span>
              ) : product.isPack ? (
                <span className="pointer-events-none absolute top-4 start-4 bg-cream border border-hairline px-3 py-1.5 text-xs font-semibold text-bronze">
                  Pack thématique
                </span>
              ) : null}
            </div>

            {gallery.length > 1 ? (
              <div className="grid grid-cols-4 gap-3">
                {gallery.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`Afficher l'image ${idx + 1}`}
                    aria-current={idx === activeImageIdx ? "true" : undefined}
                    className={cn(
                      "relative aspect-[4/5] overflow-hidden bg-subtle border transition-colors cursor-pointer",
                      idx === activeImageIdx
                        ? "border-bronze ring-1 ring-bronze"
                        : "border-hairline hover:border-gold-deep"
                    )}
                  >
                    <Image
                      src={img.url}
                      alt={img.altText || product.name}
                      fill
                      sizes="140px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Right: Product Info & Actions */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-bronze">
              {product.category.parent ? (
                <Link
                  href={`/gammes/${product.category.parent.slug}`}
                  className="hover:underline underline-offset-4"
                >
                  {product.category.parent.name}
                </Link>
              ) : null}
              {product.category.parent ? <span aria-hidden="true">/</span> : null}
              <Link
                href={`/categories/${product.category.slug}`}
                className="hover:underline underline-offset-4"
              >
                {product.category.name}
              </Link>
            </div>

            <h1 className="mt-3 font-serif text-[38px] font-medium leading-[1.04] tracking-[-0.025em] text-ink sm:text-[48px]">
              {product.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
              <span className="text-ink-muted">Réf. : {activeSku}</span>
              {inStock ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 font-semibold",
                    isLowStock
                      ? "bg-warning-bg text-warning"
                      : "bg-success-bg text-success"
                  )}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {isLowStock
                    ? `Plus que ${activeStock} en stock`
                    : "En stock"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 bg-danger-bg px-2.5 py-1 font-semibold text-danger">
                  Rupture de stock
                </span>
              )}
            </div>

            {/* Price */}
            <div className="mt-6 flex flex-wrap items-baseline gap-3.5 border-y border-hairline py-5">
              <strong className="font-serif text-[34px] font-semibold tabular-nums text-ink">
                {formatPrice(activePrice, settings.currency, settings.locale)}
              </strong>
              {product.originalPrice && product.originalPrice > activePrice ? (
                <del className="text-base tabular-nums text-ink-muted">
                  {formatPrice(product.originalPrice, settings.currency, settings.locale)}
                </del>
              ) : null}
              {product.activeOffer ? (
                <span className="bg-cream border border-hairline px-2.5 py-1 text-xs font-semibold text-bronze">
                  {product.activeOffer.title}
                </span>
              ) : null}
            </div>

            <p className="mt-6 text-sm leading-[1.8] text-ink-body sm:text-[15px]">
              {product.shortDescription}
            </p>

            {/* Variants Selector (Color / Size) */}
            {product.variants.length > 0 ? (
              <div className="mt-7">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-bronze">
                  Option sélectionnée :{" "}
                  <span className="normal-case tracking-normal text-ink">
                    {selectedVariant?.label}
                  </span>
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5" role="radiogroup" aria-label="Options du produit">
                  {product.variants.map((variant) => {
                    const selected = variant.id === selectedVariantId;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          setQuantity(1);
                        }}
                        className={cn(
                          "inline-flex min-h-11 items-center gap-2.5 border px-4 text-xs font-medium transition-colors cursor-pointer",
                          selected
                            ? "border-ink bg-ink text-cream"
                            : variant.inStock
                              ? "border-hairline bg-surface text-ink hover:border-bronze"
                              : "border-hairline bg-subtle text-ink-muted line-through opacity-75"
                        )}
                      >
                        {variant.colorHex ? (
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-3.5 rounded-full border border-ink/30 shrink-0"
                            style={{ backgroundColor: variant.colorHex }}
                          />
                        ) : null}
                        <span>{variant.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Pack Contents Breakdown */}
            {product.isPack && product.packItems.length > 0 ? (
              <div className="mt-7 border border-hairline bg-cream p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-serif text-2xl font-medium text-ink">
                    <Gift className="h-5 w-5 text-bronze" aria-hidden="true" />
                    <span>Contenu de ce pack</span>
                  </h2>
                  {product.packItemsValue && product.packItemsValue > activePrice ? (
                    <span className="text-xs font-semibold text-success">
                      Économisez{" "}
                      {formatPrice(
                        product.packItemsValue - activePrice,
                        settings.currency,
                        settings.locale
                      )}
                    </span>
                  ) : null}
                </div>
                <ul className="mt-4 divide-y divide-hairline">
                  {product.packItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center bg-surface border border-hairline text-xs font-semibold text-bronze">
                          {item.quantity}×
                        </span>
                        <Link
                          href={`/produits/${item.componentProduct.slug}`}
                          className="truncate font-medium text-ink hover:text-bronze hover:underline"
                        >
                          {item.componentProduct.name}
                        </Link>
                      </div>
                      <span className="shrink-0 text-xs tabular-nums text-ink-muted">
                        {formatPrice(
                          item.componentProduct.price * item.quantity,
                          settings.currency,
                          settings.locale
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Quantity & Add to Cart */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <div className="inline-flex items-center justify-between border border-hairline bg-surface sm:w-auto">
                <button
                  type="button"
                  disabled={!inStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Diminuer la quantité"
                  className="inline-flex h-12 w-12 items-center justify-center text-ink hover:bg-cream disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-12 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={!inStock || quantity >= activeStock}
                  onClick={() => setQuantity((q) => Math.min(activeStock, q + 1))}
                  aria-label="Augmenter la quantité"
                  className="inline-flex h-12 w-12 items-center justify-center text-ink hover:bg-cream disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!inStock}
                onClick={handleAddToCart}
                className="btn-gold-primary flex min-h-12 flex-1 items-center justify-center gap-3 px-8 text-xs font-semibold uppercase tracking-[0.12em] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {!inStock ? (
                  <span>Actuellement indisponible</span>
                ) : justAdded ? (
                  <>
                    <Check className="h-4.5 w-4.5" aria-hidden="true" />
                    <span>Ajouté au panier</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4.5 w-4.5" aria-hidden="true" />
                    <span>Ajouter au panier</span>
                  </>
                )}
              </button>
            </div>

            {/* Full Description */}
            <div className="mt-8 border-t border-hairline pt-6 space-y-3">
              <h2 className="font-serif text-2xl font-medium text-ink">Description</h2>
              <p className="text-sm leading-[1.85] text-ink-body">
                {product.description}
              </p>
            </div>

            {/* Attributes Pills */}
            {product.attributes.length > 0 ? (
              <div className="mt-6 flex flex-wrap gap-2">
                {product.attributes.map((attr) => (
                  <span
                    key={attr.id}
                    className="border border-hairline bg-cream px-3 py-1 text-xs font-medium text-ink-body"
                  >
                    {attr.value}
                  </span>
                ))}
              </div>
            ) : null}

            {/* Delivery & COD Reassurance */}
            <div className="mt-8 grid gap-4 border-t border-hairline pt-6 sm:grid-cols-3 text-xs text-ink-body">
              <div className="flex items-start gap-2.5">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />
                <span>
                  Livraison offerte dès{" "}
                  {formatPrice(settings.freeShippingThreshold, settings.currency, settings.locale)}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />
                <span>Paiement à la livraison partout en Tunisie</span>
              </div>
              <div className="flex items-start gap-2.5">
                <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />
                <span>Retours &amp; échanges sous 14 jours</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Reviews (if present) */}
      {reviews.length > 0 ? (
        <section className="bg-cream border-t border-hairline py-16">
          <div className="boutique-container">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
              Avis clients
            </span>
            <h2 className="mt-2 font-serif text-4xl font-medium text-ink">
              Ce qu&apos;ils en <em>pensent</em>
            </h2>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {reviews.map((rev) => (
                <article key={rev.id} className="border border-hairline bg-surface p-6">
                  <div className="flex gap-1 text-gold-deep" aria-label={`${rev.rating} étoiles sur 5`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="h-4 w-4"
                        fill={i < rev.rating ? "currentColor" : "none"}
                      />
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-ink-body">
                    « {rev.comment} »
                  </p>
                  <p className="mt-4 text-xs font-semibold text-ink">
                    {rev.authorName}
                    {rev.authorLocation ? ` — ${rev.authorLocation}` : ""}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Related Products */}
      {relatedProducts.length > 0 ? (
        <section className="boutique-container py-16 sm:py-20">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
            Dans le même esprit
          </span>
          <h2 className="mt-2 font-serif text-[36px] font-medium text-ink sm:text-[46px]">
            Vous aimerez <em>aussi</em>
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                currency={settings.currency}
                locale={settings.locale}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Fullscreen Zoom Modal */}
      {zoomOpen && activeImage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Aperçu agrandi : ${product.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Fermer l'aperçu agrandi"
            className="absolute top-5 end-5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink hover:bg-cream cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="relative h-[82vh] w-full max-w-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={activeImage.url}
              alt={activeImage.altText || product.name}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
