import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import type {
  AttributeFacetDTO,
  CatalogResponseDTO,
  ProductDetailDTO,
  ProductSuggestionDTO,
} from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error-handler";
import { computeProductPricing } from "../../utils/pricing";
import { computeEffectiveStock } from "../../utils/inventory";
import { productFullInclude, serializeProduct } from "./product.serializer";

export const productsRouter = Router();

const suggestionsQuerySchema = z.object({
  q: z.string().trim().min(1).max(80),
});

const catalogQuerySchema = z.object({
  gamme: z.string().trim().optional(),
  category: z.string().trim().optional(),
  search: z.string().trim().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  promo: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  inStock: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  color: z.string().trim().optional(),
  material: z.string().trim().optional(),
  age: z.string().trim().optional(),
  occasion: z.string().trim().optional(),
  tag: z.string().trim().optional(),
  sort: z.enum(["popular", "newest", "price_asc", "price_desc"]).default("popular"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

productsRouter.get(
  "/suggestions",
  validate({ query: suggestionsQuerySchema }),
  async (req, res, next) => {
    try {
      const q = String(req.query.q);
      const now = new Date();

      const [products, activeOffers] = await Promise.all([
        prisma.product.findMany({
          where: {
            isActive: true,
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { shortDescription: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
              { category: { name: { contains: q, mode: "insensitive" } } },
              { attributes: { some: { value: { contains: q, mode: "insensitive" } } } },
            ],
          },
          take: 6,
          orderBy: [{ salesCount: "desc" }, { name: "asc" }],
          include: {
            category: { select: { id: true, name: true, parentId: true } },
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
            variants: { where: { isActive: true }, select: { id: true, stock: true, isActive: true } },
            packItems: {
              include: {
                componentVariant: {
                  select: { stock: true, isActive: true, priceOverride: true },
                },
                componentProduct: {
                  select: {
                    stock: true,
                    isActive: true,
                    price: true,
                    variants: {
                      where: { isActive: true },
                      select: { id: true, stock: true, isActive: true },
                    },
                  },
                },
              },
            },
          },
        }),
        prisma.categoryOffer.findMany({
          where: {
            isActive: true,
            startsAt: { lte: now },
            expiresAt: { gte: now },
          },
        }),
      ]);

      const suggestions: ProductSuggestionDTO[] = products.map((product) => {
        const pricing = computeProductPricing(
          product.price,
          product.compareAtPrice,
          product.category.id,
          product.category.parentId,
          activeOffers
        );

        const availableStock = computeEffectiveStock(product);

        return {
          id: product.id,
          name: product.name,
          slug: product.slug,
          effectivePrice: pricing.effectivePrice,
          originalPrice: pricing.originalPrice,
          imageUrl: product.images[0]?.url ?? null,
          categoryName: product.category.name,
          inStock: availableStock > 0,
          isPack: product.isPack,
        };
      });

      res.json({ success: true, data: suggestions });
    } catch (err) {
      next(err);
    }
  }
);

productsRouter.get(
  "/",
  validate({ query: catalogQuerySchema }),
  async (req, res, next) => {
    try {
      const q = req.query as unknown as z.infer<typeof catalogQuerySchema>;
      const now = new Date();

      const where: Prisma.ProductWhereInput = {
        isActive: true,
      };

      const andFilters: Prisma.ProductWhereInput[] = [];

      if (q.gamme) {
        andFilters.push({
          OR: [
            { category: { slug: q.gamme } },
            { category: { parent: { slug: q.gamme } } },
          ],
        });
      }

      if (q.category) {
        andFilters.push({
          OR: [
            { category: { slug: q.category } },
            { category: { parent: { slug: q.category } } },
          ],
        });
      }

      if (q.search) {
        andFilters.push({
          OR: [
            { name: { contains: q.search, mode: "insensitive" } },
            { shortDescription: { contains: q.search, mode: "insensitive" } },
            { description: { contains: q.search, mode: "insensitive" } },
            { sku: { contains: q.search, mode: "insensitive" } },
            { category: { name: { contains: q.search, mode: "insensitive" } } },
            { category: { parent: { name: { contains: q.search, mode: "insensitive" } } } },
            { attributes: { some: { value: { contains: q.search, mode: "insensitive" } } } },
          ],
        });
      }

      if (q.color) {
        andFilters.push({
          attributes: { some: { type: "COLOR", slug: q.color } },
        });
      }
      if (q.material) {
        andFilters.push({
          attributes: { some: { type: "MATERIAL", slug: q.material } },
        });
      }
      if (q.age) {
        andFilters.push({
          attributes: { some: { type: "AGE", slug: q.age } },
        });
      }
      if (q.occasion) {
        andFilters.push({
          attributes: { some: { type: "OCCASION", slug: q.occasion } },
        });
      }
      if (q.tag) {
        andFilters.push({
          attributes: { some: { type: "TAG", slug: q.tag } },
        });
      }

      if (andFilters.length > 0) {
        where.AND = andFilters;
      }

      const [rawProducts, activeOffers, allActiveForFacets] = await Promise.all([
        prisma.product.findMany({
          where,
          include: productFullInclude,
        }),
        prisma.categoryOffer.findMany({
          where: {
            isActive: true,
            startsAt: { lte: now },
            expiresAt: { gte: now },
          },
        }),
        prisma.product.findMany({
          where: {
            isActive: true,
            ...(q.gamme
              ? {
                  OR: [
                    { category: { slug: q.gamme } },
                    { category: { parent: { slug: q.gamme } } },
                  ],
                }
              : {}),
          },
          select: {
            price: true,
            attributes: { select: { type: true, value: true, slug: true } },
          },
        }),
      ]);

      // Serialize with live pricing & pack/variant effective stock
      let serialized = rawProducts.map((p) => serializeProduct(p, activeOffers));

      if (q.promo) {
        serialized = serialized.filter((p) => p.isOnPromo);
      }
      if (q.inStock) {
        serialized = serialized.filter((p) => p.inStock);
      }
      if (q.minPrice !== undefined) {
        serialized = serialized.filter((p) => p.effectivePrice >= q.minPrice!);
      }
      if (q.maxPrice !== undefined) {
        serialized = serialized.filter((p) => p.effectivePrice <= q.maxPrice!);
      }

      // Sort on computed values so effectivePrice & popularity are 100% exact
      serialized.sort((a, b) => {
        switch (q.sort) {
          case "price_asc":
            return a.effectivePrice - b.effectivePrice;
          case "price_desc":
            return b.effectivePrice - a.effectivePrice;
          case "newest":
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          case "popular":
          default:
            return b.salesCount - a.salesCount || a.name.localeCompare(b.name, "fr");
        }
      });

      const total = serialized.length;
      const totalPages = Math.max(1, Math.ceil(total / q.limit));
      const safePage = Math.min(q.page, totalPages);
      const start = (safePage - 1) * q.limit;
      const paginatedItems = serialized.slice(start, start + q.limit);

      // Compute attribute facets
      const facetBuckets: Record<"COLOR" | "MATERIAL" | "AGE" | "OCCASION", Map<string, AttributeFacetDTO>> = {
        COLOR: new Map(),
        MATERIAL: new Map(),
        AGE: new Map(),
        OCCASION: new Map(),
      };

      let minObserved = Number.POSITIVE_INFINITY;
      let maxObserved = 0;

      for (const item of allActiveForFacets) {
        const priceNum = Number(item.price);
        if (priceNum < minObserved) minObserved = priceNum;
        if (priceNum > maxObserved) maxObserved = priceNum;

        for (const attr of item.attributes) {
          if (
            attr.type === "COLOR" ||
            attr.type === "MATERIAL" ||
            attr.type === "AGE" ||
            attr.type === "OCCASION"
          ) {
            const bucket = facetBuckets[attr.type];
            const existing = bucket.get(attr.slug);
            if (existing) {
              existing.count += 1;
            } else {
              bucket.set(attr.slug, {
                type: attr.type,
                value: attr.value,
                slug: attr.slug,
                count: 1,
              });
            }
          }
        }
      }

      const toSortedFacets = (map: Map<string, AttributeFacetDTO>) =>
        Array.from(map.values()).sort(
          (a, b) => b.count - a.count || a.value.localeCompare(b.value, "fr")
        );

      const response: CatalogResponseDTO = {
        items: paginatedItems,
        pagination: {
          page: safePage,
          limit: q.limit,
          total,
          totalPages,
        },
        facets: {
          colors: toSortedFacets(facetBuckets.COLOR),
          materials: toSortedFacets(facetBuckets.MATERIAL),
          ages: toSortedFacets(facetBuckets.AGE),
          occasions: toSortedFacets(facetBuckets.OCCASION),
          priceRange: {
            min: Number.isFinite(minObserved) ? Math.floor(minObserved) : 0,
            max: maxObserved > 0 ? Math.ceil(maxObserved) : 300,
          },
        },
      };

      res.json({ success: true, data: response });
    } catch (err) {
      next(err);
    }
  }
);

productsRouter.get("/:slug", async (req, res, next) => {
  try {
    const slug = req.params.slug;
    const now = new Date();

    const [product, activeOffers] = await Promise.all([
      prisma.product.findFirst({
        where: { slug, isActive: true },
        include: productFullInclude,
      }),
      prisma.categoryOffer.findMany({
        where: {
          isActive: true,
          startsAt: { lte: now },
          expiresAt: { gte: now },
        },
      }),
    ]);

    if (!product) {
      throw new AppError(404, "PRODUCT_NOT_FOUND", "Produit introuvable.");
    }

    const parentId = product.category.parentId ?? product.category.id;

    const [relatedRaw, reviews] = await Promise.all([
      prisma.product.findMany({
        where: {
          isActive: true,
          id: { not: product.id },
          OR: [
            { categoryId: product.categoryId },
            { category: { parentId } },
          ],
        },
        orderBy: [{ salesCount: "desc" }, { createdAt: "desc" }],
        take: 4,
        include: productFullInclude,
      }),
      prisma.review.findMany({
        where: { isVisible: true, productId: product.id },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
    ]);

    const detail: ProductDetailDTO = {
      product: serializeProduct(product, activeOffers),
      relatedProducts: relatedRaw.map((p) => serializeProduct(p, activeOffers)),
      reviews: reviews.map((r) => ({
        id: r.id,
        authorName: r.authorName,
        authorLocation: r.authorLocation,
        rating: r.rating,
        comment: r.comment,
        productId: r.productId,
        productName: product.name,
        isVisible: r.isVisible,
        createdAt: r.createdAt.toISOString(),
      })),
    };

    res.json({ success: true, data: detail });
  } catch (err) {
    next(err);
  }
});
