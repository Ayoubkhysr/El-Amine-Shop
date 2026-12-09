"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Heart, Plus } from "lucide-react";
import type { ProductDTO } from "@alamine/shared";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const WISHLIST_KEY = "alamine_shop_wishlist_v1";

interface ProductCardProps {
  product: ProductDTO;
  currency: string;
  locale: string;
  className?: string;
}

export function ProductCard({
  product,
  currency,
  locale,
  className,
}: ProductCardProps) {
  const { addItem, openCart } = useCart();
  const [liked, setLiked] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const primaryImg = product.images[0]?.url ?? null;
  const secondaryImg = product.images[1]?.url ?? primaryImg;
  const hasMultipleVariants = product.variants.length > 1;
  const defaultVariant = product.variants.find((v) => v.inStock) ?? product.variants[0] ?? null;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(WISHLIST_KEY);
      if (raw) {
        const ids = JSON.parse(raw) as unknown;
        if (Array.isArray(ids) && ids.includes(product.id)) {
          setLiked(true);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [product.id]);

  function toggleWishlist() {
    setLiked((prev) => {
      const next = !prev;
      try {
        const raw = window.localStorage.getItem(WISHLIST_KEY);
        const existing: string[] = raw && Array.isArray(JSON.parse(raw)) ? JSON.parse(raw) : [];
        const updated = next
          ? Array.from(new Set([...existing, product.id]))
          : existing.filter((id) => id !== product.id);
        window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  function handleQuickAdd() {
    if (!product.inStock) return;
    addItem(
      {
        productId: product.id,
        variantId: defaultVariant?.id ?? null,
        variantLabel: defaultVariant?.label ?? null,
        slug: product.slug,
        name: product.name,
        sku: defaultVariant?.sku ?? product.sku,
        price: defaultVariant ? defaultVariant.effectivePrice : product.effectivePrice,
        originalPrice: product.originalPrice,
        imageUrl: defaultVariant?.imageUrl ?? primaryImg,
        maxStock: defaultVariant ? defaultVariant.stock : product.availableStock,
        isPack: product.isPack,
      },
      1
    );
    setJustAdded(true);
    openCart();
    window.setTimeout(() => setJustAdded(false), 1600);
  }

  const badgeLabel = !product.inStock
    ? "Rupture"
    : product.isPack
      ? "Pack"
      : product.discountPercent
        ? `-${product.discountPercent}%`
        : null;

  return (
    <article className={cn("group min-w-0 flex flex-col", className)}>
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-subtle">
        <Link
          href={`/produits/${product.slug}`}
          className="block h-full w-full"
          aria-label={`Voir ${product.name}`}
        >
          {primaryImg ? (
            <Image
              src={primaryImg}
              alt={product.images[0]?.altText || product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : null}

          {secondaryImg && secondaryImg !== primaryImg ? (
            <Image
              src={secondaryImg}
              alt=""
              aria-hidden="true"
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover opacity-0 transition-[opacity,transform] duration-500 ease-out group-hover:opacity-100 group-hover:scale-[1.04]"
            />
          ) : null}
        </Link>

        {badgeLabel ? (
          <span
            className={cn(
              "pointer-events-none absolute top-3 start-3 px-2.5 py-1.5 text-xs font-semibold tracking-[0.06em]",
              !product.inStock
                ? "bg-ink text-cream"
                : product.isPack
                  ? "bg-cream text-bronze border border-hairline"
                  : "bg-surface text-bronze"
            )}
          >
            {badgeLabel}
          </span>
        ) : null}

        <button
          type="button"
          onClick={toggleWishlist}
          aria-label={`${liked ? "Retirer des favoris" : "Ajouter aux favoris"} : ${product.name}`}
          aria-pressed={liked}
          className={cn(
            "absolute top-2.5 end-2.5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface/95 shadow-xs transition-colors hover:bg-cream cursor-pointer",
            liked ? "text-bronze" : "text-ink"
          )}
        >
          <Heart className="h-4.5 w-4.5" fill={liked ? "currentColor" : "none"} />
        </button>

        {hasMultipleVariants && product.inStock ? (
          <Link
            href={`/produits/${product.slug}`}
            className="absolute inset-x-0 bottom-0 flex min-h-11 items-center justify-center gap-2 bg-surface/95 px-3 py-3 text-xs font-semibold tracking-wide text-ink transition-[opacity,transform] duration-250 ease-out sm:translate-y-full sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 hover:bg-cream"
          >
            <span>Choisir une option</span>
            <Plus className="h-4 w-4 text-bronze" aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            disabled={!product.inStock}
            onClick={handleQuickAdd}
            className="absolute inset-x-0 bottom-0 flex min-h-11 items-center justify-center gap-2 bg-surface/95 px-3 py-3 text-xs font-semibold tracking-wide text-ink transition-[opacity,transform] duration-250 ease-out sm:translate-y-full sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 hover:bg-cream disabled:cursor-not-allowed disabled:bg-surface/90 disabled:text-ink-muted cursor-pointer"
          >
            {!product.inStock ? (
              <span>Indisponible</span>
            ) : justAdded ? (
              <>
                <Check className="h-4 w-4 text-success" aria-hidden="true" />
                <span>Ajouté au panier</span>
              </>
            ) : (
              <>
                <span>Ajouter au panier</span>
                <Plus className="h-4 w-4 text-bronze" aria-hidden="true" />
              </>
            )}
          </button>
        )}
      </div>

      <div className="pt-4 flex flex-col flex-1">
        <p className="text-xs font-medium uppercase tracking-[0.1em] text-ink-muted">
          {product.category.parent ? product.category.parent.name : product.category.name}
        </p>

        <h3 className="mt-1.5 font-serif text-[21px] font-medium leading-snug text-ink">
          <Link
            href={`/produits/${product.slug}`}
            className="hover:text-bronze transition-colors line-clamp-2"
          >
            {product.name}
          </Link>
        </h3>

        {product.variants.some((v) => v.colorHex) ? (
          <div className="mt-2 flex items-center gap-1.5" aria-label="Couleurs disponibles">
            {product.variants
              .filter((v) => v.colorHex)
              .slice(0, 4)
              .map((variant) => (
                <span
                  key={variant.id}
                  title={variant.color ?? variant.label}
                  className="h-3.5 w-3.5 rounded-full border border-ink/25"
                  style={{ backgroundColor: variant.colorHex ?? undefined }}
                />
              ))}
          </div>
        ) : null}

        <div className="mt-auto pt-2.5 flex flex-wrap items-baseline gap-2.5 text-sm">
          <strong className="font-semibold tabular-nums text-ink">
            {formatPrice(product.effectivePrice, currency, locale)}
          </strong>
          {product.originalPrice ? (
            <del className="text-xs tabular-nums text-ink-muted">
              {formatPrice(product.originalPrice, currency, locale)}
            </del>
          ) : null}
        </div>
      </div>
    </article>
  );
}
