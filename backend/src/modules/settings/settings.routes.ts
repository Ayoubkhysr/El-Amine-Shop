import { Router } from "express";
import type {
  AboutConfig,
  PaymentMethodConfig,
  PromoBannerConfig,
  PublicSiteSettingsDTO,
  SocialLinksConfig,
} from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { AppError } from "../../middleware/error-handler";
import { decimalToNumber } from "../../utils/pricing";

export const settingsRouter = Router();

settingsRouter.get("/public", async (_req, res, next) => {
  try {
    const [settings, deliveryZones] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { id: "default" } }),
      prisma.deliveryZone.findMany({
        where: { isActive: true },
        orderBy: { fee: "asc" },
      }),
    ]);

    if (!settings) {
      throw new AppError(404, "SETTINGS_NOT_FOUND", "Configuration boutique introuvable.");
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
