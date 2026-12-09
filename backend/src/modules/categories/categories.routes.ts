import { Router } from "express";
import type { CategorySummaryDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { AppError } from "../../middleware/error-handler";

export const categoriesRouter = Router();

categoriesRouter.get("/", async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            products: { where: { isActive: true } },
          },
        },
      },
    });

    const roots = categories.filter((c) => c.parentId === null);
    const byParent = new Map<string, typeof categories>();

    for (const cat of categories) {
      if (cat.parentId) {
        const list = byParent.get(cat.parentId) ?? [];
        list.push(cat);
        byParent.set(cat.parentId, list);
      }
    }

    const tree: CategorySummaryDTO[] = roots.map((root) => {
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

      const totalCount =
        root._count.products + children.reduce((acc, ch) => acc + ch.productCount, 0);

      return {
        id: root.id,
        name: root.name,
        slug: root.slug,
        description: root.description,
        imageUrl: root.imageUrl,
        parentId: null,
        sortOrder: root.sortOrder,
        isActive: root.isActive,
        productCount: totalCount,
        children,
      };
    });

    res.json({ success: true, data: tree });
  } catch (err) {
    next(err);
  }
});

categoriesRouter.get("/:slug", async (req, res, next) => {
  try {
    const category = await prisma.category.findFirst({
      where: { slug: req.params.slug, isActive: true },
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        children: {
          where: { isActive: true },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          include: {
            _count: { select: { products: { where: { isActive: true } } } },
          },
        },
        _count: { select: { products: { where: { isActive: true } } } },
      },
    });

    if (!category) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "Catégorie introuvable.");
    }

    const children: CategorySummaryDTO[] = category.children.map((ch) => ({
      id: ch.id,
      name: ch.name,
      slug: ch.slug,
      description: ch.description,
      imageUrl: ch.imageUrl,
      parentId: ch.parentId,
      sortOrder: ch.sortOrder,
      isActive: ch.isActive,
      productCount: ch._count.products,
    }));

    const totalCount =
      category._count.products + children.reduce((sum, ch) => sum + ch.productCount, 0);

    res.json({
      success: true,
      data: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        imageUrl: category.imageUrl,
        parentId: category.parentId,
        parent: category.parent,
        sortOrder: category.sortOrder,
        isActive: category.isActive,
        productCount: totalCount,
        children,
      },
    });
  } catch (err) {
    next(err);
  }
});
