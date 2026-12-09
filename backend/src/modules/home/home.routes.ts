import { Router } from "express";
import type {
  AboutConfig,
  CategorySummaryDTO,
  HomePayloadDTO,
  PaymentMethodConfig,
  PromoBannerConfig,
  SocialLinksConfig,
} from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { AppError } from "../../middleware/error-handler";
import { decimalToNumber } from "../../utils/pricing";
import { productFullInclude, serializeProduct } from "../products/product.serializer";

export const homeRouter = Router();

homeRouter.get("/", async (_req, res, next) => {
  try {
    const now = new Date();

    const [banners, categoriesRaw, bestSellersRaw, activeOffers, reviews, settings, deliveryZones] =
      await Promise.all([
        prisma.banner.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        }),
        prisma.category.findMany({
          where: { isActive: true },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          include: {
            _count: { select: { products: { where: { isActive: true } } } },
          },
        }),
        prisma.product.findMany({
          where: { isActive: true },
          orderBy: [{ isFeatured: "desc" }, { salesCount: "desc" }],
          take: 8,
          include: productFullInclude,
        }),
        prisma.categoryOffer.findMany({
          where: {
            isActive: true,
            startsAt: { lte: now },
            expiresAt: { gte: now },
          },
        }),
        prisma.review.findMany({
          where: { isVisible: true },
          orderBy: { createdAt: "desc" },
          take: 10,
          include: { product: { select: { name: true } } },
        }),
        prisma.siteSetting.findUnique({ where: { id: "default" } }),
        prisma.deliveryZone.findMany({
          where: { isActive: true },
          orderBy: { fee: "asc" },
        }),
      ]);

    if (!settings) {
      throw new AppError(404, "SETTINGS_NOT_FOUND", "Configuration boutique introuvable.");
    }

    const roots = categoriesRaw.filter((c) => c.parentId === null);
    const byParent = new Map<string, typeof categoriesRaw>();
    for (const cat of categoriesRaw) {
      if (cat.parentId) {
        const list = byParent.get(cat.parentId) ?? [];
        list.push(cat);
        byParent.set(cat.parentId, list);
      }
    }

    const categories: CategorySummaryDTO[] = roots.map((root) => {
      const children = (byParent.get(root.id) ?? []).map((child) => ({
        id: child.id,
        name: child.name,
        slug: child.slug,
        description: child.description,
        imageUrl: child.imageUrl,
        parentId: child.parentId,
        sortOrder: child.sortOrder,
        isActive: child.isActive,
        productCount: child._count.products,
      }));
      return {
        id: root.id,
        name: root.name,
        slug: root.slug,
        description: root.description,
        imageUrl: root.imageUrl,
        parentId: null,
        sortOrder: root.sortOrder,
        isActive: root.isActive,
        productCount:
          root._count.products + children.reduce((sum, c) => sum + c.productCount, 0),
        children,
      };
    });

    const payload: HomePayloadDTO = {
      banners: banners.map((b) => ({
        id: b.id,
        title: b.title,
        subtitle: b.subtitle,
        ctaLabel: b.ctaLabel,
        ctaUrl: b.ctaUrl,
        imageUrl: b.imageUrl,
        mobileImageUrl: b.mobileImageUrl,
        sortOrder: b.sortOrder,
        isActive: b.isActive,
      })),
      categories,
      bestSellers: bestSellersRaw.map((p) => serializeProduct(p, activeOffers)),
      reviews: reviews.map((r) => ({
        id: r.id,
        authorName: r.authorName,
        authorLocation: r.authorLocation,
        rating: r.rating,
        comment: r.comment,
        productId: r.productId,
        productName: r.product?.name ?? null,
        isVisible: r.isVisible,
        createdAt: r.createdAt.toISOString(),
      })),
      settings: {
        shopName: settings.shopName,
        tagline: settings.tagline,
        email: settings.email,
        phone: settings.phone,
        whatsapp: settings.whatsapp,
        address: settings.address,
        socialLinks: settings.socialLinks as unknown as SocialLinksConfig,
        currency: settings.currency,
        locale: settings.locale,
        freeShippingThreshold: decimalToNumber(settings.freeShippingThreshold),
        defaultShippingFee: decimalToNumber(settings.defaultShippingFee),
        announcementBarEnabled: settings.announcementBarEnabled,
        announcementBarText: settings.announcementBarText,
        paymentMethods: settings.paymentMethods as unknown as PaymentMethodConfig[],
        aboutConfig: settings.aboutConfig as unknown as AboutConfig,
        promoBannerConfig: settings.promoBannerConfig as unknown as PromoBannerConfig,
        deliveryZones: deliveryZones.map((zone) => ({
          id: zone.id,
          name: zone.name,
          governorates: zone.governorates,
          fee: decimalToNumber(zone.fee),
          freeShippingThreshold:
            zone.freeShippingThreshold !== null
              ? decimalToNumber(zone.freeShippingThreshold)
              : null,
          estimatedDays: zone.estimatedDays,
          isActive: zone.isActive,
        })),
      },
    };

    res.json({ success: true, data: payload });
  } catch (err) {
    next(err);
  }
});
