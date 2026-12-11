import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import type { PaginatedResult, ProductDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error-handler";
import { productFullInclude, serializeProduct } from "./product.serializer";
import { computeEffectiveStock } from "../../utils/inventory";

export const adminProductsRouter = Router();

adminProductsRouter.use(requireAdmin);

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  categoryId: z.string().trim().optional(),
  gammeId: z.string().trim().optional(),
  stockStatus: z.enum(["all", "low", "out", "in"]).default("all"),
  isPack: z.enum(["all", "true", "false"]).default("all"),
  isActive: z.enum(["all", "true", "false"]).default("all"),
  sort: z
    .enum(["updated_desc", "name_asc", "price_asc", "price_desc", "stock_asc", "sales_desc"])
    .default("updated_desc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});

const imageInputSchema = z.object({
  url: z.string().min(1),
  altText: z.string().trim().max(180).default(""),
});

const variantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(2).max(64),
  label: z.string().trim().min(1).max(100),
  color: z.string().trim().max(60).nullable().optional(),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Code couleur hex invalide")
    .or(z.literal(""))
    .nullable()
    .optional(),
  size: z.string().trim().max(60).nullable().optional(),
  priceOverride: z.coerce.number().min(0).nullable().optional(),
  stock: z.coerce.number().int().min(0).default(0),
  imageUrl: z.string().trim().nullable().optional(),
  isActive: z.boolean().default(true),
});

const attributeInputSchema = z.object({
  type: z.enum(["COLOR", "MATERIAL", "AGE", "OCCASION", "TAG"]),
  value: z.string().trim().min(1).max(80),
});

const packItemInputSchema = z.object({
  componentProductId: z.string().min(1),
  componentVariantId: z.string().nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(50).default(1),
});

const createProductSchema = z.object({
  name: z.string().trim().min(2, "Le nom est requis.").max(160),
  slug: z.string().trim().min(2).max(180).optional(),
  sku: z.string().trim().min(2, "La référence SKU est requise.").max(64),
  shortDescription: z.string().trim().min(1, "Une accroche courte est requise.").max(320),
  description: z.string().trim().min(1, "La description complète est requise.").max(5000),
  price: z.coerce.number().positive("Le prix doit être supérieur à 0."),
  compareAtPrice: z.coerce.number().positive().nullable().optional(),
  stock: z.coerce.number().int().min(0).default(0),
  lowStockThreshold: z.coerce.number().int().min(0).max(500).default(5),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isPack: z.boolean().default(false),
  packStockMode: z.enum(["DERIVED", "DEDICATED"]).default("DERIVED"),
  categoryId: z.string().min(1, "La catégorie est requise."),
  images: z.array(imageInputSchema).default([]),
  variants: z.array(variantInputSchema).default([]),
  attributes: z.array(attributeInputSchema).default([]),
  packItems: z.array(packItemInputSchema).default([]),
});

const updateProductSchema = createProductSchema.partial();

adminProductsRouter.get("/stock-alerts-count", async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      include: productFullInclude,
    });
    let alertsCount = 0;
    let outOfStockCount = 0;
    for (const product of products) {
      const available = computeEffectiveStock(product);
      if (available <= product.lowStockThreshold) {
        alertsCount += 1;
        if (available === 0) outOfStockCount += 1;
      }
    }
    res.json({ success: true, data: { alertsCount, outOfStockCount } });
  } catch (err) {
    next(err);
  }
});

adminProductsRouter.get(
  "/",
  validate({ query: listQuerySchema }),
  async (req, res, next) => {
    try {
      const q = req.query as unknown as z.infer<typeof listQuerySchema>;
      const now = new Date();
      const where: Prisma.ProductWhereInput = {};
      const andFilters: Prisma.ProductWhereInput[] = [];

      if (q.search) {
        andFilters.push({
          OR: [
            { name: { contains: q.search, mode: "insensitive" } },
            { sku: { contains: q.search, mode: "insensitive" } },
            { category: { name: { contains: q.search, mode: "insensitive" } } },
          ],
        });
      }

      if (q.categoryId) {
        andFilters.push({ categoryId: q.categoryId });
      }
      if (q.gammeId) {
        andFilters.push({
          OR: [{ categoryId: q.gammeId }, { category: { parentId: q.gammeId } }],
        });
      }
      if (q.isPack !== "all") {
        andFilters.push({ isPack: q.isPack === "true" });
      }
      if (q.isActive !== "all") {
        andFilters.push({ isActive: q.isActive === "true" });
      }
      if (andFilters.length > 0) {
        where.AND = andFilters;
      }

      const [rawProducts, activeOffers] = await Promise.all([
        prisma.product.findMany({
          where,
          include: productFullInclude,
          orderBy: { updatedAt: "desc" },
        }),
        prisma.categoryOffer.findMany({
          where: { isActive: true, startsAt: { lte: now }, expiresAt: { gte: now } },
        }),
      ]);

      let items = rawProducts.map((p) => serializeProduct(p, activeOffers));

      if (q.stockStatus === "out") {
        items = items.filter((p) => p.availableStock === 0);
      } else if (q.stockStatus === "low") {
        items = items.filter(
          (p) => p.availableStock > 0 && p.availableStock <= p.lowStockThreshold
        );
      } else if (q.stockStatus === "in") {
        items = items.filter((p) => p.availableStock > p.lowStockThreshold);
      }

      items.sort((a, b) => {
        switch (q.sort) {
          case "name_asc":
            return a.name.localeCompare(b.name, "fr");
          case "price_asc":
            return a.price - b.price;
          case "price_desc":
            return b.price - a.price;
          case "stock_asc":
            return a.availableStock - b.availableStock;
          case "sales_desc":
            return b.salesCount - a.salesCount;
          case "updated_desc":
          default:
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
      });

      const total = items.length;
      const totalPages = Math.max(1, Math.ceil(total / q.limit));
      const safePage = Math.min(q.page, totalPages);
      const start = (safePage - 1) * q.limit;

      const result: PaginatedResult<ProductDTO> = {
        items: items.slice(start, start + q.limit),
        pagination: {
          page: safePage,
          limit: q.limit,
          total,
          totalPages,
        },
      };

      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminProductsRouter.post(
  "/",
  validate({ body: createProductSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof createProductSchema>;
      const finalSlug = slugify(body.slug || body.name);
      if (!finalSlug) {
        throw new AppError(400, "INVALID_SLUG", "Impossible de générer un slug valide.");
      }

      const dedupedAttributes = Array.from(
        new Map(
          body.attributes.map((a) => [`${a.type}::${slugify(a.value)}`, a])
        ).values()
      );

      const computedStock =
        !body.isPack && body.variants.length > 0
          ? body.variants
              .filter((v) => v.isActive)
              .reduce((sum, v) => sum + v.stock, 0)
          : body.stock;

      const now = new Date();
      const [created, activeOffers] = await Promise.all([
        prisma.product.create({
          data: {
            name: body.name,
            slug: finalSlug,
            sku: body.sku.toUpperCase(),
            shortDescription: body.shortDescription,
            description: body.description,
            price: body.price,
            compareAtPrice: body.compareAtPrice ?? null,
            stock: computedStock,
            lowStockThreshold: body.lowStockThreshold,
            isActive: body.isActive,
            isFeatured: body.isFeatured,
            isPack: body.isPack,
            packStockMode: body.packStockMode,
            categoryId: body.categoryId,
            images: {
              create: body.images.map((img, idx) => ({
                url: img.url,
                altText: img.altText || body.name,
                sortOrder: idx,
              })),
            },
            variants:
              !body.isPack && body.variants.length > 0
                ? {
                    create: body.variants.map((v, idx) => ({
                      sku: v.sku.toUpperCase(),
                      label: v.label,
                      color: v.color || null,
                      colorHex: v.colorHex || null,
                      size: v.size || null,
                      priceOverride: v.priceOverride ?? null,
                      stock: v.stock,
                      imageUrl: v.imageUrl || null,
                      isActive: v.isActive,
                      sortOrder: idx,
                    })),
                  }
                : undefined,
            attributes:
              dedupedAttributes.length > 0
                ? {
                    create: dedupedAttributes.map((a) => ({
                      type: a.type,
                      value: a.value,
                      slug: slugify(a.value),
                    })),
                  }
                : undefined,
            packItems:
              body.isPack && body.packItems.length > 0
                ? {
                    create: body.packItems.map((pi, idx) => ({
                      componentProductId: pi.componentProductId,
                      componentVariantId: pi.componentVariantId || null,
                      quantity: pi.quantity,
                      sortOrder: idx,
                    })),
                  }
                : undefined,
          },
          include: productFullInclude,
        }),
        prisma.categoryOffer.findMany({
          where: { isActive: true, startsAt: { lte: now }, expiresAt: { gte: now } },
        }),
      ]);

      res.status(201).json({
        success: true,
        data: serializeProduct(created, activeOffers),
      });
    } catch (err) {
      next(err);
    }
  }
);

adminProductsRouter.patch(
  "/:id",
  validate({ body: updateProductSchema }),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const body = req.body as z.infer<typeof updateProductSchema>;

      const existing = await prisma.product.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, "PRODUCT_NOT_FOUND", "Produit introuvable.");
      }

      const updated = await prisma.$transaction(async (tx) => {
        const updateData: Prisma.ProductUpdateInput = {};

        if (body.name !== undefined) updateData.name = body.name;
        if (body.slug !== undefined) updateData.slug = slugify(body.slug);
        if (body.sku !== undefined) updateData.sku = body.sku.toUpperCase();
        if (body.shortDescription !== undefined)
          updateData.shortDescription = body.shortDescription;
        if (body.description !== undefined) updateData.description = body.description;
        if (body.price !== undefined) updateData.price = body.price;
        if (body.compareAtPrice !== undefined)
          updateData.compareAtPrice = body.compareAtPrice;
        if (body.stock !== undefined) updateData.stock = body.stock;
        if (body.lowStockThreshold !== undefined)
          updateData.lowStockThreshold = body.lowStockThreshold;
        if (body.isActive !== undefined) updateData.isActive = body.isActive;
        if (body.isFeatured !== undefined) updateData.isFeatured = body.isFeatured;
        if (body.isPack !== undefined) updateData.isPack = body.isPack;
        if (body.packStockMode !== undefined)
          updateData.packStockMode = body.packStockMode;
        if (body.categoryId !== undefined) {
          updateData.category = { connect: { id: body.categoryId } };
        }

        if (body.images !== undefined) {
          await tx.productImage.deleteMany({ where: { productId: id } });
          if (body.images.length > 0) {
            await tx.productImage.createMany({
              data: body.images.map((img, idx) => ({
                productId: id,
                url: img.url,
                altText: img.altText || body.name || existing.name,
                sortOrder: idx,
              })),
            });
          }
        }

        if (body.attributes !== undefined) {
          await tx.productAttribute.deleteMany({ where: { productId: id } });
          const deduped = Array.from(
            new Map(
              body.attributes.map((a) => [`${a.type}::${slugify(a.value)}`, a])
            ).values()
          );
          if (deduped.length > 0) {
            await tx.productAttribute.createMany({
              data: deduped.map((a) => ({
                productId: id,
                type: a.type,
                value: a.value,
                slug: slugify(a.value),
              })),
            });
          }
        }

        if (body.variants !== undefined) {
          const isPackFinal = body.isPack ?? existing.isPack;
          await tx.productVariant.deleteMany({ where: { productId: id } });
          if (!isPackFinal && body.variants.length > 0) {
            await tx.productVariant.createMany({
              data: body.variants.map((v, idx) => ({
                productId: id,
                sku: v.sku.toUpperCase(),
                label: v.label,
                color: v.color || null,
                colorHex: v.colorHex || null,
                size: v.size || null,
                priceOverride: v.priceOverride ?? null,
                stock: v.stock,
                imageUrl: v.imageUrl || null,
                isActive: v.isActive,
                sortOrder: idx,
              })),
            });
            updateData.stock = body.variants
              .filter((v) => v.isActive)
              .reduce((sum, v) => sum + v.stock, 0);
          }
        }

        if (body.packItems !== undefined) {
          const isPackFinal = body.isPack ?? existing.isPack;
          await tx.packItem.deleteMany({ where: { packId: id } });
          if (isPackFinal && body.packItems.length > 0) {
            const safeItems = body.packItems.filter((pi) => pi.componentProductId !== id);
            if (safeItems.length > 0) {
              await tx.packItem.createMany({
                data: safeItems.map((pi, idx) => ({
                  packId: id,
                  componentProductId: pi.componentProductId,
                  componentVariantId: pi.componentVariantId || null,
                  quantity: pi.quantity,
                  sortOrder: idx,
                })),
              });
            }
          }
        }

        return tx.product.update({
          where: { id },
          data: updateData,
          include: productFullInclude,
        });
      });

      const now = new Date();
      const activeOffers = await prisma.categoryOffer.findMany({
        where: { isActive: true, startsAt: { lte: now }, expiresAt: { gte: now } },
      });

      res.json({
        success: true,
        data: serializeProduct(updated, activeOffers),
      });
    } catch (err) {
      next(err);
    }
  }
);

adminProductsRouter.delete("/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id);

    const usedInPacks = await prisma.packItem.count({
      where: { componentProductId: id },
    });
    if (usedInPacks > 0) {
      throw new AppError(
        409,
        "PRODUCT_IN_PACK",
        "Ce produit fait partie d'un ou plusieurs packs. Retirez-le des packs avant de le supprimer."
      );
    }

    await prisma.product.delete({ where: { id } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});
