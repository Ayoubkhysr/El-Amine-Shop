import { Router } from "express";
import { z } from "zod";
import type {
  AboutConfig,
  BannerDTO,
  PaymentMethodConfig,
  PromoBannerConfig,
  PublicSiteSettingsDTO,
  SocialLinksConfig,
  StaticPageDTO,
} from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error-handler";
import { decimalToNumber } from "../../utils/pricing";

export const adminCmsRouter = Router();
export const adminSettingsRouter = Router();

adminCmsRouter.use(requireAdmin);
adminSettingsRouter.use(requireAdmin);

// --- Banners ---
const bannerSchema = z.object({
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(320).nullable().optional(),
  ctaLabel: z.string().trim().max(80).nullable().optional(),
  ctaUrl: z.string().trim().max(240).nullable().optional(),
  imageUrl: z.string().trim().min(1),
  mobileImageUrl: z.string().trim().nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const reorderBannersSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

adminCmsRouter.get("/banners", async (_req, res, next) => {
  try {
    const banners = await prisma.banner.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    const data: BannerDTO[] = banners.map((b) => ({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle,
      ctaLabel: b.ctaLabel,
      ctaUrl: b.ctaUrl,
      imageUrl: b.imageUrl,
      mobileImageUrl: b.mobileImageUrl,
      sortOrder: b.sortOrder,
      isActive: b.isActive,
    }));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminCmsRouter.post(
  "/banners",
  validate({ body: bannerSchema }),
  async (req, res, next) => {
    try {
      const b = req.body as z.infer<typeof bannerSchema>;
      const created = await prisma.banner.create({
        data: {
          title: b.title,
          subtitle: b.subtitle || null,
          ctaLabel: b.ctaLabel || null,
          ctaUrl: b.ctaUrl || null,
          imageUrl: b.imageUrl,
          mobileImageUrl: b.mobileImageUrl || null,
          sortOrder: b.sortOrder,
          isActive: b.isActive,
        },
      });
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

adminCmsRouter.patch(
  "/banners/reorder",
  validate({ body: reorderBannersSchema }),
  async (req, res, next) => {
    try {
      const { ids } = req.body as z.infer<typeof reorderBannersSchema>;
      await prisma.$transaction(
        ids.map((id, idx) =>
          prisma.banner.update({
            where: { id },
            data: { sortOrder: idx + 1 },
          })
        )
      );
      res.json({ success: true, data: { reordered: true } });
    } catch (err) {
      next(err);
    }
  }
);

adminCmsRouter.patch(
  "/banners/:id",
  validate({ body: bannerSchema.partial() }),
  async (req, res, next) => {
    try {
      const b = req.body as Partial<z.infer<typeof bannerSchema>>;
      await prisma.banner.update({
        where: { id: String(req.params.id) },
        data: {
          ...(b.title !== undefined ? { title: b.title } : {}),
          ...(b.subtitle !== undefined ? { subtitle: b.subtitle || null } : {}),
          ...(b.ctaLabel !== undefined ? { ctaLabel: b.ctaLabel || null } : {}),
          ...(b.ctaUrl !== undefined ? { ctaUrl: b.ctaUrl || null } : {}),
          ...(b.imageUrl !== undefined ? { imageUrl: b.imageUrl } : {}),
          ...(b.mobileImageUrl !== undefined
            ? { mobileImageUrl: b.mobileImageUrl || null }
            : {}),
          ...(b.sortOrder !== undefined ? { sortOrder: b.sortOrder } : {}),
          ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
        },
      });
      res.json({ success: true, data: { updated: true } });
    } catch (err) {
      next(err);
    }
  }
);

adminCmsRouter.delete("/banners/:id", async (req, res, next) => {
  try {
    await prisma.banner.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

// --- Static Pages ---
const staticPageSchema = z.object({
  title: z.string().trim().min(2).max(160),
  content: z.string().trim().min(10),
  seoDescription: z.string().trim().max(260).nullable().optional(),
  isPublished: z.boolean().default(true),
});

adminCmsRouter.get("/pages", async (_req, res, next) => {
  try {
    const pages = await prisma.staticPage.findMany({ orderBy: { slug: "asc" } });
    const data: StaticPageDTO[] = pages.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      content: p.content,
      seoDescription: p.seoDescription,
      isPublished: p.isPublished,
      updatedAt: p.updatedAt.toISOString(),
    }));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminCmsRouter.put(
  "/pages/:slug",
  validate({ body: staticPageSchema }),
  async (req, res, next) => {
    try {
      const slug = String(req.params.slug);
      const b = req.body as z.infer<typeof staticPageSchema>;
      const page = await prisma.staticPage.upsert({
        where: { slug },
        update: {
          title: b.title,
          content: b.content,
          seoDescription: b.seoDescription || null,
          isPublished: b.isPublished,
        },
        create: {
          slug,
          title: b.title,
          content: b.content,
          seoDescription: b.seoDescription || null,
          isPublished: b.isPublished,
        },
      });
      res.json({
        success: true,
        data: {
          id: page.id,
          slug: page.slug,
          title: page.title,
          content: page.content,
          seoDescription: page.seoDescription,
          isPublished: page.isPublished,
          updatedAt: page.updatedAt.toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// --- Site Settings (Shop info, Announcement bar, About config, Promo banner, Payment methods) ---
const updateSettingsSchema = z.object({
  shopName: z.string().trim().min(2).max(100).optional(),
  tagline: z.string().trim().max(320).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().min(6).max(40).optional(),
  whatsapp: z.string().trim().max(40).nullable().optional(),
  address: z.string().trim().min(4).max(250).optional(),
  socialLinks: z
    .object({
      instagram: z.string().trim().optional(),
      facebook: z.string().trim().optional(),
      tiktok: z.string().trim().optional(),
    })
    .optional(),
  currency: z.string().trim().min(3).max(5).optional(),
  locale: z.string().trim().min(2).max(15).optional(),
  freeShippingThreshold: z.coerce.number().min(0).optional(),
  defaultShippingFee: z.coerce.number().min(0).optional(),
  announcementBarEnabled: z.boolean().optional(),
  announcementBarText: z.string().trim().max(600).optional(),
  paymentMethods: z
    .array(
      z.object({
        code: z.string().min(2),
        label: z.string().min(2),
        description: z.string(),
        enabled: z.boolean(),
      })
    )
    .optional(),
  aboutConfig: z
    .object({
      heroTitle: z.string(),
      heroSubtitle: z.string(),
      storyTitle: z.string(),
      storyParagraphs: z.array(z.string()),
      craftsmanshipQuote: z.string(),
      imageUrl: z.string(),
      pillars: z.array(
        z.object({
          title: z.string(),
          description: z.string(),
        })
      ),
    })
    .optional(),
  promoBannerConfig: z
    .object({
      title: z.string(),
      subtitle: z.string(),
      ctaLabel: z.string(),
      ctaUrl: z.string(),
      imageUrl: z.string(),
      enabled: z.boolean(),
    })
    .optional(),
});

adminSettingsRouter.get("/", async (_req, res, next) => {
  try {
    const [settings, deliveryZones] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { id: "default" } }),
      prisma.deliveryZone.findMany({ orderBy: { fee: "asc" } }),
    ]);

    if (!settings) {
      throw new AppError(404, "SETTINGS_NOT_FOUND", "Paramètres introuvables.");
    }

    const dto: PublicSiteSettingsDTO = {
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
    };

    res.json({ success: true, data: dto });
  } catch (err) {
    next(err);
  }
});

adminSettingsRouter.put(
  "/",
  validate({ body: updateSettingsSchema }),
  async (req, res, next) => {
    try {
      const b = req.body as z.infer<typeof updateSettingsSchema>;
      await prisma.siteSetting.update({
        where: { id: "default" },
        data: {
          ...(b.shopName !== undefined ? { shopName: b.shopName } : {}),
          ...(b.tagline !== undefined ? { tagline: b.tagline } : {}),
          ...(b.email !== undefined ? { email: b.email } : {}),
          ...(b.phone !== undefined ? { phone: b.phone } : {}),
          ...(b.whatsapp !== undefined ? { whatsapp: b.whatsapp } : {}),
          ...(b.address !== undefined ? { address: b.address } : {}),
          ...(b.socialLinks !== undefined ? { socialLinks: b.socialLinks } : {}),
          ...(b.currency !== undefined ? { currency: b.currency.toUpperCase() } : {}),
          ...(b.locale !== undefined ? { locale: b.locale } : {}),
          ...(b.freeShippingThreshold !== undefined
            ? { freeShippingThreshold: b.freeShippingThreshold }
            : {}),
          ...(b.defaultShippingFee !== undefined
            ? { defaultShippingFee: b.defaultShippingFee }
            : {}),
          ...(b.announcementBarEnabled !== undefined
            ? { announcementBarEnabled: b.announcementBarEnabled }
            : {}),
          ...(b.announcementBarText !== undefined
            ? { announcementBarText: b.announcementBarText }
            : {}),
          ...(b.paymentMethods !== undefined ? { paymentMethods: b.paymentMethods } : {}),
          ...(b.aboutConfig !== undefined ? { aboutConfig: b.aboutConfig } : {}),
          ...(b.promoBannerConfig !== undefined
            ? { promoBannerConfig: b.promoBannerConfig }
            : {}),
        },
      });
      res.json({ success: true, data: { updated: true } });
    } catch (err) {
      next(err);
    }
  }
);
