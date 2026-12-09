import { Router } from "express";
import { z } from "zod";
import type { PromoValidationResponseDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { validate } from "../../middleware/validate";
import { promoRateLimiter } from "../../middleware/rate-limit";
import { computeServerCheckout } from "../orders/order-pricing.service";

export const promosRouter = Router();

const validatePromoSchema = z.object({
  code: z.string().trim().min(2, "Veuillez saisir un code promo.").max(40),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().nullable().optional(),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1, "Votre panier est vide."),
  governorate: z.string().trim().optional(),
});

promosRouter.post(
  "/validate",
  promoRateLimiter,
  validate({ body: validatePromoSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof validatePromoSchema>;
      const computed = await computeServerCheckout(prisma, {
        items: body.items,
        promoCode: body.code,
        governorate: body.governorate,
      });

      const response: PromoValidationResponseDTO = {
        code: computed.promo!.code,
        description: computed.promo!.description,
        discountType: computed.promo!.discountType,
        discountValue: computed.promo!.discountValue,
        subtotal: computed.subtotal,
        discountAmount: computed.discountAmount,
        shippingCost: computed.shippingCost,
        total: computed.total,
        freeShippingApplied: computed.freeShippingApplied,
      };

      res.json({ success: true, data: response });
    } catch (err) {
      next(err);
    }
  }
);
