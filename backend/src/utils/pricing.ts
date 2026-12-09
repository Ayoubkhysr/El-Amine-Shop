import type { CategoryOffer, Prisma } from "@prisma/client";
import type { ActiveOfferDTO } from "@alamine/shared";

export function decimalToNumber(value: Prisma.Decimal | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return Number(Number(value).toFixed(3));
}

export function roundMoney(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export interface ComputedPrice {
  effectivePrice: number;
  originalPrice: number | null;
  isOnPromo: boolean;
  discountPercent: number | null;
  activeOffer: ActiveOfferDTO | null;
}

export function computeProductPricing(
  basePriceInput: Prisma.Decimal | number,
  compareAtPriceInput: Prisma.Decimal | number | null,
  categoryId: string,
  parentCategoryId: string | null,
  activeOffers: CategoryOffer[]
): ComputedPrice {
  const basePrice = decimalToNumber(basePriceInput);
  const compareAtPrice =
    compareAtPriceInput !== null ? decimalToNumber(compareAtPriceInput) : null;

  const matchingOffers = activeOffers.filter(
    (offer) => offer.categoryId === categoryId || offer.categoryId === parentCategoryId
  );

  let bestOfferPrice = basePrice;
  let bestOffer: CategoryOffer | null = null;

  for (const offer of matchingOffers) {
    const val = decimalToNumber(offer.discountValue);
    const candidate =
      offer.discountType === "PERCENTAGE"
        ? roundMoney(basePrice * (1 - val / 100))
        : roundMoney(Math.max(0, basePrice - val));

    if (candidate < bestOfferPrice) {
      bestOfferPrice = candidate;
      bestOffer = offer;
    }
  }

  const effectivePrice = bestOffer ? bestOfferPrice : basePrice;
  const referenceOriginal =
    compareAtPrice && compareAtPrice > effectivePrice
      ? compareAtPrice
      : bestOffer && basePrice > effectivePrice
        ? basePrice
        : null;

  const isOnPromo = referenceOriginal !== null && referenceOriginal > effectivePrice;
  const discountPercent =
    isOnPromo && referenceOriginal
      ? Math.round(((referenceOriginal - effectivePrice) / referenceOriginal) * 100)
      : null;

  return {
    effectivePrice,
    originalPrice: referenceOriginal,
    isOnPromo,
    discountPercent,
    activeOffer: bestOffer
      ? {
          id: bestOffer.id,
          title: bestOffer.title,
          discountType: bestOffer.discountType,
          discountValue: decimalToNumber(bestOffer.discountValue),
          expiresAt: bestOffer.expiresAt.toISOString(),
        }
      : null,
  };
}
