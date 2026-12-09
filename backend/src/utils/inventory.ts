import type { PackStockMode, Prisma } from "@prisma/client";
import { decimalToNumber, roundMoney } from "./pricing";

export interface StockVariantLike {
  id: string;
  stock: number;
  isActive: boolean;
}

export interface StockPackItemLike {
  quantity: number;
  componentVariant?: {
    stock: number;
    isActive: boolean;
    priceOverride: Prisma.Decimal | null;
  } | null;
  componentProduct: {
    stock: number;
    isActive: boolean;
    price: Prisma.Decimal;
    variants?: StockVariantLike[];
  };
}

export interface StockProductLike {
  stock: number;
  isPack: boolean;
  packStockMode: PackStockMode;
  variants?: StockVariantLike[];
  packItems?: StockPackItemLike[];
}

export function computeSingleProductStock(
  stock: number,
  variants?: StockVariantLike[]
): number {
  const activeVariants = (variants ?? []).filter((v) => v.isActive);
  if (activeVariants.length > 0) {
    return activeVariants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
  }
  return Math.max(0, stock);
}

export function computeEffectiveStock(product: StockProductLike): number {
  if (product.isPack) {
    if (product.packStockMode === "DEDICATED") {
      return Math.max(0, product.stock);
    }

    const items = product.packItems ?? [];
    if (items.length === 0) {
      return Math.max(0, product.stock);
    }

    let minBundles = Number.POSITIVE_INFINITY;
    for (const item of items) {
      if (!item.componentProduct.isActive || item.quantity <= 0) {
        return 0;
      }
      const componentAvail = item.componentVariant
        ? item.componentVariant.isActive
          ? Math.max(0, item.componentVariant.stock)
          : 0
        : computeSingleProductStock(
            item.componentProduct.stock,
            item.componentProduct.variants
          );

      const possible = Math.floor(componentAvail / item.quantity);
      if (possible < minBundles) {
        minBundles = possible;
      }
    }

    return Number.isFinite(minBundles) ? Math.max(0, minBundles) : 0;
  }

  return computeSingleProductStock(product.stock, product.variants);
}

export function computePackComponentsValue(packItems?: StockPackItemLike[]): number | null {
  if (!packItems || packItems.length === 0) return null;
  const total = packItems.reduce((sum, item) => {
    const unit =
      item.componentVariant?.priceOverride !== null &&
      item.componentVariant?.priceOverride !== undefined
        ? decimalToNumber(item.componentVariant.priceOverride)
        : decimalToNumber(item.componentProduct.price);
    return sum + unit * item.quantity;
  }, 0);
  return roundMoney(total);
}
