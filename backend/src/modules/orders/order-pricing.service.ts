import type { Prisma, PrismaClient } from "@prisma/client";
import type { CheckoutLineInput } from "@alamine/shared";
import { AppError } from "../../middleware/error-handler";
import { computeProductPricing, decimalToNumber, roundMoney } from "../../utils/pricing";
import { computeEffectiveStock, computeSingleProductStock } from "../../utils/inventory";
import { productFullInclude, type ProductWithRelations } from "../products/product.serializer";

export type DbClient = PrismaClient | Prisma.TransactionClient;

export interface PricedOrderLine {
  product: ProductWithRelations;
  variantId: string | null;
  variantLabel: string | null;
  sku: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface ComputedCheckout {
  lines: PricedOrderLine[];
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  total: number;
  currency: string;
  freeShippingApplied: boolean;
  promo: {
    id: string;
    code: string;
    description: string | null;
    discountType: "PERCENTAGE" | "FIXED";
    discountValue: number;
    maxUses: number | null;
  } | null;
  deliveryZone: {
    id: string;
    name: string;
    estimatedDays: string;
  } | null;
  /** Required stock deductions aggregated across all lines & DERIVED pack components */
  productDeductions: Map<string, number>;
  variantDeductions: Map<string, number>;
}

function addToMap(map: Map<string, number>, key: string, amount: number) {
  map.set(key, (map.get(key) ?? 0) + amount);
}

export async function computeServerCheckout(
  db: DbClient,
  input: {
    items: CheckoutLineInput[];
    promoCode?: string | null;
    governorate?: string | null;
  }
): Promise<ComputedCheckout> {
  if (!input.items.length) {
    throw new AppError(400, "EMPTY_CART", "Votre panier est vide.");
  }

  const now = new Date();
  const productIds = Array.from(new Set(input.items.map((i) => i.productId)));

  const [products, activeOffers, settings, deliveryZones] = await Promise.all([
    db.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      include: productFullInclude,
    }),
    db.categoryOffer.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        expiresAt: { gte: now },
      },
    }),
    db.siteSetting.findUnique({ where: { id: "default" } }),
    db.deliveryZone.findMany({ where: { isActive: true } }),
  ]);

  if (!settings) {
    throw new AppError(500, "SETTINGS_MISSING", "Configuration de la boutique introuvable.");
  }

  const productById = new Map(products.map((p) => [p.id, p]));
  const lines: PricedOrderLine[] = [];
  const productDeductions = new Map<string, number>();
  const variantDeductions = new Map<string, number>();
  const productStockBudget = new Map<string, { name: string; available: number }>();
  const variantStockBudget = new Map<string, { name: string; available: number }>();

  for (const rawItem of input.items) {
    const qty = Math.floor(rawItem.quantity);
    if (qty <= 0 || qty > 99) {
      throw new AppError(400, "INVALID_QUANTITY", "Quantité invalide dans le panier.");
    }

    const product = productById.get(rawItem.productId);
    if (!product) {
      throw new AppError(
        400,
        "PRODUCT_UNAVAILABLE",
        "Un article de votre panier n'est plus disponible."
      );
    }

    const activeVariants = product.variants.filter((v) => v.isActive);
    let selectedVariant = null as (typeof activeVariants)[number] | null;

    if (activeVariants.length > 0) {
      if (rawItem.variantId) {
        selectedVariant = activeVariants.find((v) => v.id === rawItem.variantId) ?? null;
        if (!selectedVariant) {
          throw new AppError(
            400,
            "VARIANT_UNAVAILABLE",
            `L'option choisie pour « ${product.name} » n'est plus disponible.`
          );
        }
      } else {
        selectedVariant = activeVariants.find((v) => v.stock > 0) ?? activeVariants[0];
      }
    }

    // Track stock requirements accurately (variants, simple products, DEDICATED packs, DERIVED packs)
    if (product.isPack) {
      if (product.packStockMode === "DEDICATED") {
        productStockBudget.set(product.id, {
          name: product.name,
          available: Math.max(0, product.stock),
        });
        addToMap(productDeductions, product.id, qty);
      } else {
        const effectivePackStock = computeEffectiveStock(product);
        if (effectivePackStock < qty) {
          throw new AppError(
            409,
            "INSUFFICIENT_STOCK",
            `Stock insuffisant pour « ${product.name} » (disponible : ${effectivePackStock}).`
          );
        }
        for (const packItem of product.packItems) {
          const needed = packItem.quantity * qty;
          if (packItem.componentVariantId && packItem.componentVariant) {
            variantStockBudget.set(packItem.componentVariantId, {
              name: `${packItem.componentProduct.name} (${packItem.componentVariant.label})`,
              available: Math.max(0, packItem.componentVariant.stock),
            });
            addToMap(variantDeductions, packItem.componentVariantId, needed);
          } else {
            const compActiveVars = packItem.componentProduct.variants.filter((v) => v.isActive);
            if (compActiveVars.length > 0) {
              // Deduct from component variants with highest stock available
              const totalComp = computeSingleProductStock(
                packItem.componentProduct.stock,
                packItem.componentProduct.variants
              );
              if (totalComp < needed) {
                throw new AppError(
                  409,
                  "INSUFFICIENT_STOCK",
                  `Stock insuffisant pour le composant « ${packItem.componentProduct.name} » du pack « ${product.name} ».`
                );
              }
              let remaining = needed;
              const sortedVars = [...compActiveVars].sort((a, b) => b.stock - a.stock);
              for (const v of sortedVars) {
                if (remaining <= 0) break;
                const alreadyUsed = variantDeductions.get(v.id) ?? 0;
                const avail = Math.max(0, v.stock - alreadyUsed);
                if (avail > 0) {
                  const take = Math.min(avail, remaining);
                  variantStockBudget.set(v.id, {
                    name: packItem.componentProduct.name,
                    available: Math.max(0, v.stock),
                  });
                  addToMap(variantDeductions, v.id, take);
                  remaining -= take;
                }
              }
              if (remaining > 0) {
                throw new AppError(
                  409,
                  "INSUFFICIENT_STOCK",
                  `Stock insuffisant pour « ${product.name} ».`
                );
              }
            } else {
              productStockBudget.set(packItem.componentProduct.id, {
                name: packItem.componentProduct.name,
                available: Math.max(0, packItem.componentProduct.stock),
              });
              addToMap(productDeductions, packItem.componentProduct.id, needed);
            }
          }
        }
      }
    } else if (selectedVariant) {
      variantStockBudget.set(selectedVariant.id, {
        name: `${product.name} (${selectedVariant.label})`,
        available: Math.max(0, selectedVariant.stock),
      });
      addToMap(variantDeductions, selectedVariant.id, qty);
    } else {
      productStockBudget.set(product.id, {
        name: product.name,
        available: Math.max(0, product.stock),
      });
      addToMap(productDeductions, product.id, qty);
    }

    const basePrice =
      selectedVariant?.priceOverride !== null && selectedVariant?.priceOverride !== undefined
        ? selectedVariant.priceOverride
        : product.price;

    const pricing = computeProductPricing(
      basePrice,
      product.compareAtPrice,
      product.category.id,
      product.category.parentId,
      activeOffers
    );

    const lineTotal = roundMoney(pricing.effectivePrice * qty);

    lines.push({
      product,
      variantId: selectedVariant?.id ?? null,
      variantLabel: selectedVariant?.label ?? null,
      sku: selectedVariant?.sku ?? product.sku,
      imageUrl: selectedVariant?.imageUrl ?? product.images[0]?.url ?? null,
      unitPrice: pricing.effectivePrice,
      quantity: qty,
      lineTotal,
    });
  }

  // Verify aggregated stock deductions across all lines & packs
  for (const [productId, required] of productDeductions.entries()) {
    const budget = productStockBudget.get(productId);
    if (budget && required > budget.available) {
      throw new AppError(
        409,
        "INSUFFICIENT_STOCK",
        `Stock insuffisant pour « ${budget.name} » (disponible : ${budget.available}).`
      );
    }
  }
  for (const [variantId, required] of variantDeductions.entries()) {
    const budget = variantStockBudget.get(variantId);
    if (budget && required > budget.available) {
      throw new AppError(
        409,
        "INSUFFICIENT_STOCK",
        `Stock insuffisant pour « ${budget.name} » (disponible : ${budget.available}).`
      );
    }
  }

  const subtotal = roundMoney(lines.reduce((sum, l) => sum + l.lineTotal, 0));

  // Validate optional Promo Code server-side
  let discountAmount = 0;
  let promoSummary: ComputedCheckout["promo"] = null;

  const trimmedCode = input.promoCode?.trim().toUpperCase();
  if (trimmedCode) {
    const promo = await db.promoCode.findUnique({ where: { code: trimmedCode } });
    if (!promo || !promo.isActive) {
      throw new AppError(400, "INVALID_PROMO", "Ce code promo n'est pas valide.");
    }
    if (promo.startsAt && promo.startsAt > now) {
      throw new AppError(400, "PROMO_NOT_STARTED", "Ce code promo n'est pas encore actif.");
    }
    if (promo.expiresAt && promo.expiresAt < now) {
      throw new AppError(400, "PROMO_EXPIRED", "Ce code promo a expiré.");
    }
    if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
      throw new AppError(
        400,
        "PROMO_EXHAUSTED",
        "Ce code promo a atteint sa limite d'utilisations."
      );
    }
    if (promo.minOrderAmount !== null) {
      const minAmt = decimalToNumber(promo.minOrderAmount);
      if (subtotal < minAmt) {
        throw new AppError(
          400,
          "PROMO_MIN_AMOUNT",
          `Ce code promo s'applique à partir de ${minAmt.toFixed(3)} ${settings.currency} d'achat.`
        );
      }
    }

    const val = decimalToNumber(promo.discountValue);
    discountAmount =
      promo.discountType === "PERCENTAGE"
        ? roundMoney((subtotal * val) / 100)
        : roundMoney(Math.min(subtotal, val));

    promoSummary = {
      id: promo.id,
      code: promo.code,
      description: promo.description,
      discountType: promo.discountType,
      discountValue: val,
      maxUses: promo.maxUses,
    };
  }

  // Resolve Delivery Zone & Shipping Cost
  const normalizedGov = input.governorate?.trim().toLowerCase() ?? "";
  const matchedZone = normalizedGov
    ? deliveryZones.find((z) =>
        z.governorates.some((g) => g.trim().toLowerCase() === normalizedGov)
      ) ?? null
    : null;

  const baseShippingFee = matchedZone
    ? decimalToNumber(matchedZone.fee)
    : decimalToNumber(settings.defaultShippingFee);

  const freeThreshold =
    matchedZone && matchedZone.freeShippingThreshold !== null
      ? decimalToNumber(matchedZone.freeShippingThreshold)
      : decimalToNumber(settings.freeShippingThreshold);

  const afterDiscount = roundMoney(Math.max(0, subtotal - discountAmount));
  const freeShippingApplied = freeThreshold > 0 && afterDiscount >= freeThreshold;
  const shippingCost = freeShippingApplied ? 0 : baseShippingFee;
  const total = roundMoney(afterDiscount + shippingCost);

  return {
    lines,
    subtotal,
    discountAmount,
    shippingCost,
    total,
    currency: settings.currency,
    freeShippingApplied,
    promo: promoSummary,
    deliveryZone: matchedZone
      ? {
          id: matchedZone.id,
          name: matchedZone.name,
          estimatedDays: matchedZone.estimatedDays,
        }
      : null,
    productDeductions,
    variantDeductions,
  };
}
