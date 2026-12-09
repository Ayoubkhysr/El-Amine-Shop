import { Router } from "express";
import { z } from "zod";
import type { CategorySummaryDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error-handler";

export const adminCategoriesRouter = Router();

adminCategoriesRouter.use(requireAdmin);

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const createCategorySchema = z.object({
  name: z.string().trim().min(2, "Le nom est requis.").max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(400).nullable().optional(),
  imageUrl: z.string().trim().nullable().optional(),
  parentId: z.string().trim().nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const updateCategorySchema = createCategorySchema.partial();

adminCategoriesRouter.get("/", async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { products: true } },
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
          root._count.products + children.reduce((sum, ch) => sum + ch.productCount, 0),
        children,
      };
    });

    res.json({ success: true, data: tree });
  } catch (err) {
    next(err);
  }
});

adminCategoriesRouter.post(
  "/",
  validate({ body: createCategorySchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof createCategorySchema>;
      const finalSlug = slugify(body.slug || body.name);
      if (!finalSlug) {
        throw new AppError(400, "INVALID_SLUG", "Slug invalide.");
      }

      if (body.parentId) {
        const parent = await prisma.category.findUnique({ where: { id: body.parentId } });
        if (!parent || parent.parentId !== null) {
          throw new AppError(
            400,
            "INVALID_PARENT",
            "Une sous-catégorie doit être rattachée à une gamme principale."
          );
        }
      }

      const created = await prisma.category.create({
        data: {
          name: body.name,
          slug: finalSlug,
          description: body.description || null,
          imageUrl: body.imageUrl || null,
          parentId: body.parentId || null,
          sortOrder: body.sortOrder,
          isActive: body.isActive,
        },
        include: { _count: { select: { products: true } } },
      });

      res.status(201).json({
        success: true,
        data: {
          id: created.id,
          name: created.name,
          slug: created.slug,
          description: created.description,
          imageUrl: created.imageUrl,
          parentId: created.parentId,
          sortOrder: created.sortOrder,
          isActive: created.isActive,
          productCount: created._count.products,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

adminCategoriesRouter.patch(
  "/:id",
  validate({ body: updateCategorySchema }),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const body = req.body as z.infer<typeof updateCategorySchema>;

      const existing = await prisma.category.findUnique({
        where: { id },
        include: { _count: { select: { children: true } } },
      });
      if (!existing) {
        throw new AppError(404, "CATEGORY_NOT_FOUND", "Catégorie introuvable.");
      }

      if (body.parentId !== undefined && body.parentId !== null) {
        if (body.parentId === id) {
          throw new AppError(
            400,
            "INVALID_PARENT",
            "Une catégorie ne peut pas être son propre parent."
          );
        }
        if (existing._count.children > 0) {
          throw new AppError(
            400,
            "HAS_CHILDREN",
            "Cette gamme contient déjà des sous-catégories et ne peut pas devenir une sous-catégorie."
          );
        }
      }

      const updated = await prisma.category.update({
        where: { id },
        data: {
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.slug !== undefined ? { slug: slugify(body.slug) } : {}),
          ...(body.description !== undefined ? { description: body.description || null } : {}),
          ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl || null } : {}),
          ...(body.parentId !== undefined ? { parentId: body.parentId || null } : {}),
          ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        },
        include: { _count: { select: { products: true } } },
      });

      res.json({
        success: true,
        data: {
          id: updated.id,
          name: updated.name,
          slug: updated.slug,
          description: updated.description,
          imageUrl: updated.imageUrl,
          parentId: updated.parentId,
          sortOrder: updated.sortOrder,
          isActive: updated.isActive,
          productCount: updated._count.products,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

adminCategoriesRouter.delete("/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id);

    const cat = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true, children: true } } },
    });

    if (!cat) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "Catégorie introuvable.");
    }
    if (cat._count.children > 0) {
      throw new AppError(
        409,
        "CATEGORY_HAS_CHILDREN",
        "Supprimez ou déplacez d'abord les sous-catégories rattachées à cette gamme."
      );
    }
    if (cat._count.products > 0) {
      throw new AppError(
        409,
        "CATEGORY_HAS_PRODUCTS",
        `Impossible de supprimer : ${cat._count.products} produit(s) sont encore rattachés à cette catégorie.`
      );
    }

    await prisma.category.delete({ where: { id } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});
