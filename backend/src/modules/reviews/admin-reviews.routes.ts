import { Router } from "express";
import { z } from "zod";
import type { ReviewDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";

export const adminReviewsRouter = Router();

adminReviewsRouter.use(requireAdmin);

const createReviewSchema = z.object({
  authorName: z.string().trim().min(2).max(100),
  authorLocation: z.string().trim().max(80).nullable().optional(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(800),
  productId: z.string().trim().nullable().optional(),
  isVisible: z.boolean().default(true),
});

adminReviewsRouter.get("/", async (_req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      include: { product: { select: { name: true } } },
    });

    const data: ReviewDTO[] = reviews.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      authorLocation: r.authorLocation,
      rating: r.rating,
      comment: r.comment,
      productId: r.productId,
      productName: r.product?.name ?? null,
      isVisible: r.isVisible,
      createdAt: r.createdAt.toISOString(),
    }));

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminReviewsRouter.post(
  "/",
  validate({ body: createReviewSchema }),
  async (req, res, next) => {
    try {
      const b = req.body as z.infer<typeof createReviewSchema>;
      const created = await prisma.review.create({
        data: {
          authorName: b.authorName,
          authorLocation: b.authorLocation || null,
          rating: b.rating,
          comment: b.comment,
          productId: b.productId || null,
          isVisible: b.isVisible,
        },
      });
      res.status(201).json({ success: true, data: { id: created.id } });
    } catch (err) {
      next(err);
    }
  }
);

adminReviewsRouter.patch(
  "/:id",
  validate({ body: createReviewSchema.partial() }),
  async (req, res, next) => {
    try {
      const b = req.body as Partial<z.infer<typeof createReviewSchema>>;
      await prisma.review.update({
        where: { id: String(req.params.id) },
        data: {
          ...(b.authorName !== undefined ? { authorName: b.authorName } : {}),
          ...(b.authorLocation !== undefined ? { authorLocation: b.authorLocation || null } : {}),
          ...(b.rating !== undefined ? { rating: b.rating } : {}),
          ...(b.comment !== undefined ? { comment: b.comment } : {}),
          ...(b.productId !== undefined ? { productId: b.productId || null } : {}),
          ...(b.isVisible !== undefined ? { isVisible: b.isVisible } : {}),
        },
      });
      res.json({ success: true, data: { updated: true } });
    } catch (err) {
      next(err);
    }
  }
);

adminReviewsRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.review.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});
