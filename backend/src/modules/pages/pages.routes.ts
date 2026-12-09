import { Router } from "express";
import type { StaticPageDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { AppError } from "../../middleware/error-handler";

export const pagesRouter = Router();

pagesRouter.get("/:slug", async (req, res, next) => {
  try {
    const page = await prisma.staticPage.findFirst({
      where: { slug: req.params.slug, isPublished: true },
    });

    if (!page) {
      throw new AppError(404, "PAGE_NOT_FOUND", "Page introuvable.");
    }

    const dto: StaticPageDTO = {
      id: page.id,
      slug: page.slug,
      title: page.title,
      content: page.content,
      seoDescription: page.seoDescription,
      isPublished: page.isPublished,
      updatedAt: page.updatedAt.toISOString(),
    };

    res.json({ success: true, data: dto });
  } catch (err) {
    next(err);
  }
});
