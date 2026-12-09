import { Router } from "express";
import type { ReviewDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";

export const reviewsRouter = Router();

reviewsRouter.get("/", async (_req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { isVisible: true },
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
