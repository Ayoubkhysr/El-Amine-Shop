import { Router } from "express";
import { z } from "zod";
import type { AdminCategoryOfferDTO, AdminPromoCodeDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { decimalToNumber } from "../../utils/pricing";

export const adminPromoCodesRouter = Router();
export const adminCategoryOffersRouter = Router();

adminPromoCodesRouter.use(requireAdmin);
adminCategoryOffersRouter.use(requireAdmin);

const promoCodeSchema = z.object({
  code: z.string().trim().min(2).max(40),
  description: z.string().trim().max(250).nullable().optional(),
  discountType: z.enum(["PERCENTAGE", "FIXED"]),
  discountValue: z.coerce.number().positive(),
  minOrderAmount: z.coerce.number().min(0).nullable().optional(),
  maxUses: z.coerce.number().int().positive().nullable().optional(),
  startsAt: z.string().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
});

adminPromoCodesRouter.get("/", async (_req, res, next) => {
  try {
    const promos = await prisma.promoCode.findMany({
      orderBy: { createdAt: "desc" },
    });
    const data: AdminPromoCodeDTO[] = promos.map((p) => ({
      id: p.id,
      code: p.code,
      description: p.description,
      discountType: p.discountType,
      discountValue: decimalToNumber(p.discountValue),
      minOrderAmount: p.minOrderAmount !== null ? decimalToNumber(p.minOrderAmount) : null,
      maxUses: p.maxUses,
      usedCount: p.usedCount,
      startsAt: p.startsAt?.toISOString() ?? null,
      expiresAt: p.expiresAt?.toISOString() ?? null,
      isActive: p.isActive,
      createdAt: p.createdAt.toISOString(),
    }));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminPromoCodesRouter.post(
  "/",
  validate({ body: promoCodeSchema }),
  async (req, res, next) => {
    try {
      const b = req.body as z.infer<typeof promoCodeSchema>;
      const created = await prisma.promoCode.create({
        data: {
          code: b.code.toUpperCase(),
          description: b.description || null,
          discountType: b.discountType,
          discountValue: b.discountValue,
          minOrderAmount: b.minOrderAmount ?? null,
          maxUses: b.maxUses ?? null,
          startsAt: b.startsAt ? new Date(b.startsAt) : null,
          expiresAt: b.expiresAt ? new Date(b.expiresAt) : null,
          isActive: b.isActive,
        },
      });
      res.status(201).json({ success: true, data: { id: created.id } });
    } catch (err) {
      next(err);
    }
  }
);

adminPromoCodesRouter.patch(
  "/:id",
  validate({ body: promoCodeSchema.partial() }),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const b = req.body as Partial<z.infer<typeof promoCodeSchema>>;
      await prisma.promoCode.update({
        where: { id },
        data: {
          ...(b.code !== undefined ? { code: b.code.toUpperCase() } : {}),
          ...(b.description !== undefined ? { description: b.description || null } : {}),
          ...(b.discountType !== undefined ? { discountType: b.discountType } : {}),
          ...(b.discountValue !== undefined ? { discountValue: b.discountValue } : {}),
          ...(b.minOrderAmount !== undefined ? { minOrderAmount: b.minOrderAmount } : {}),
          ...(b.maxUses !== undefined ? { maxUses: b.maxUses } : {}),
          ...(b.startsAt !== undefined
            ? { startsAt: b.startsAt ? new Date(b.startsAt) : null }
            : {}),
          ...(b.expiresAt !== undefined
            ? { expiresAt: b.expiresAt ? new Date(b.expiresAt) : null }
            : {}),
          ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
        },
      });
      res.json({ success: true, data: { updated: true } });
    } catch (err) {
      next(err);
    }
  }
);

adminPromoCodesRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.promoCode.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

// --- Category Offers ---
const categoryOfferSchema = z.object({
  title: z.string().trim().min(3).max(160),
  categoryId: z.string().min(1),
  discountType: z.enum(["PERCENTAGE", "FIXED"]),
  discountValue: z.coerce.number().positive(),
  startsAt: z.string().min(1),
  expiresAt: z.string().min(1),
  isActive: z.boolean().default(true),
});

adminCategoryOffersRouter.get("/", async (_req, res, next) => {
  try {
    const offers = await prisma.categoryOffer.findMany({
      orderBy: { createdAt: "desc" },
      include: { category: { select: { name: true } } },
    });
    const data: AdminCategoryOfferDTO[] = offers.map((o) => ({
      id: o.id,
      title: o.title,
      categoryId: o.categoryId,
      categoryName: o.category.name,
      discountType: o.discountType,
      discountValue: decimalToNumber(o.discountValue),
      startsAt: o.startsAt.toISOString(),
      expiresAt: o.expiresAt.toISOString(),
      isActive: o.isActive,
      createdAt: o.createdAt.toISOString(),
    }));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminCategoryOffersRouter.post(
  "/",
  validate({ body: categoryOfferSchema }),
  async (req, res, next) => {
    try {
      const b = req.body as z.infer<typeof categoryOfferSchema>;
      const created = await prisma.categoryOffer.create({
        data: {
          title: b.title,
          categoryId: b.categoryId,
          discountType: b.discountType,
          discountValue: b.discountValue,
          startsAt: new Date(b.startsAt),
          expiresAt: new Date(b.expiresAt),
          isActive: b.isActive,
        },
      });
      res.status(201).json({ success: true, data: { id: created.id } });
    } catch (err) {
      next(err);
    }
  }
);

adminCategoryOffersRouter.patch(
  "/:id",
  validate({ body: categoryOfferSchema.partial() }),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const b = req.body as Partial<z.infer<typeof categoryOfferSchema>>;
      await prisma.categoryOffer.update({
        where: { id },
        data: {
          ...(b.title !== undefined ? { title: b.title } : {}),
          ...(b.categoryId !== undefined ? { categoryId: b.categoryId } : {}),
          ...(b.discountType !== undefined ? { discountType: b.discountType } : {}),
          ...(b.discountValue !== undefined ? { discountValue: b.discountValue } : {}),
          ...(b.startsAt !== undefined ? { startsAt: new Date(b.startsAt) } : {}),
          ...(b.expiresAt !== undefined ? { expiresAt: new Date(b.expiresAt) } : {}),
          ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
        },
      });
      res.json({ success: true, data: { updated: true } });
    } catch (err) {
      next(err);
    }
  }
);

adminCategoryOffersRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.categoryOffer.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});
