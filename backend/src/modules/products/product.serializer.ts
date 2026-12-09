import type { CategoryOffer, Prisma } from "@prisma/client";
import type { ProductDTO } from "@alamine/shared";
import { computeProductPricing, decimalToNumber } from "../../utils/pricing";
import {
  computeEffectiveStock,
  computePackComponentsValue,
  computeSingleProductStock,
} from "../../utils/inventory";

export const productFullInclude = {
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
      parentId: true,
      parent: {
        select: { id: true, name: true, slug: true },
      },
    },
  },
  images: {
    orderBy: { sortOrder: "asc" as const },
  },
  variants: {
    where: { isActive: true },
    orderBy: { sortOrder: "asc" as const },
  },
  attributes: {
    orderBy: [{ type: "asc" as const }, { value: "asc" as const }],
  },
  packItems: {
    orderBy: { sortOrder: "asc" as const },
    include: {
      componentVariant: {
        select: {
          id: true,
          label: true,
          color: true,
          size: true,
          stock: true,
          isActive: true,
          priceOverride: true,
        },
      },
      componentProduct: {
        select: {
          id: true,
          name: true,
          slug: true,
          sku: true,
          price: true,
          stock: true,
          isActive: true,
          images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
          variants: {
            where: { isActive: true },
            select: { id: true, stock: true, isActive: true },
          },
        },
      },
    },
  },
} satisfies Prisma.ProductInclude;

export type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof productFullInclude;
}>;

export function serializeProduct(
  product: ProductWithRelations,
  activeOffers: CategoryOffer[]
): ProductDTO {
  const pricing = computeProductPricing(
    product.price,
    product.compareAtPrice,
    product.category.id,
    product.category.parentId,
    activeOffers
  );

  const availableStock = computeEffectiveStock(product);
  const packItemsValue = product.isPack
    ? computePackComponentsValue(product.packItems)
    : null;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    shortDescription: product.shortDescription,
    description: product.description,
    price: decimalToNumber(product.price),
    compareAtPrice:
      product.compareAtPrice !== null ? decimalToNumber(product.compareAtPrice) : null,
    effectivePrice: pricing.effectivePrice,
    originalPrice: pricing.originalPrice,
    isOnPromo: pricing.isOnPromo,
    discountPercent: pricing.discountPercent,
    activeOffer: pricing.activeOffer,
    stock: product.stock,
    availableStock,
    lowStockThreshold: product.lowStockThreshold,
    inStock: availableStock > 0,
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    isPack: product.isPack,
    packStockMode: product.packStockMode,
    packItemsValue,
    salesCount: product.salesCount,
    category: {
      id: product.category.id,
      name: product.category.name,
      slug: product.category.slug,
      parent: product.category.parent
        ? {
            id: product.category.parent.id,
            name: product.category.parent.name,
            slug: product.category.parent.slug,
          }
        : null,
    },
    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      altText: img.altText,
      sortOrder: img.sortOrder,
    })),
    variants: product.variants.map((variant) => {
      const baseVariantPrice =
        variant.priceOverride !== null ? variant.priceOverride : product.price;
      const variantPricing = computeProductPricing(
        baseVariantPrice,
        product.compareAtPrice,
        product.category.id,
        product.category.parentId,
        activeOffers
      );
      return {
        id: variant.id,
        sku: variant.sku,
        label: variant.label,
        color: variant.color,
        colorHex: variant.colorHex,
        size: variant.size,
        priceOverride:
          variant.priceOverride !== null ? decimalToNumber(variant.priceOverride) : null,
        effectivePrice: variantPricing.effectivePrice,
        stock: variant.stock,
        inStock: variant.stock > 0,
        imageUrl: variant.imageUrl,
        isActive: variant.isActive,
        sortOrder: variant.sortOrder,
      };
    }),
    attributes: product.attributes.map((attr) => ({
      id: attr.id,
      type: attr.type,
      value: attr.value,
      slug: attr.slug,
    })),
    packItems: product.packItems.map((pi) => ({
      id: pi.id,
      quantity: pi.quantity,
      componentProduct: {
        id: pi.componentProduct.id,
        name: pi.componentProduct.name,
        slug: pi.componentProduct.slug,
        sku: pi.componentProduct.sku,
        price: decimalToNumber(pi.componentProduct.price),
        imageUrl: pi.componentProduct.images[0]?.url ?? null,
        availableStock: computeSingleProductStock(
          pi.componentProduct.stock,
          pi.componentProduct.variants
        ),
      },
      componentVariant: pi.componentVariant
        ? {
            id: pi.componentVariant.id,
            label: pi.componentVariant.label,
            color: pi.componentVariant.color,
            size: pi.componentVariant.size,
            stock: pi.componentVariant.stock,
          }
        : null,
    })),
    createdAt: product.createdAt.toISOString(),
  };
}
