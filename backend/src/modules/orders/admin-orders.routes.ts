import { Router } from "express";
import { z } from "zod";
import type { OrderStatus, Prisma } from "@prisma/client";
import type { AdminOrderDTO, AdminOrdersListDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error-handler";
import { decimalToNumber } from "../../utils/pricing";
import { streamDeliveryNotePdf } from "./delivery-note.pdf";

export const adminOrdersRouter = Router();

adminOrdersRouter.use(requireAdmin);

const listQuerySchema = z.object({
  statut: z
    .enum([
      "all",
      "en-attente",
      "expediees",
      "retours",
      "PENDING",
      "CONFIRMED",
      "SHIPPED",
      "DELIVERED",
      "RETURNED",
      "CANCELLED",
    ])
    .default("all"),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const updateStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "SHIPPED",
    "DELIVERED",
    "RETURNED",
    "CANCELLED",
  ]),
  notes: z.string().trim().max(500).nullable().optional(),
});

function serializeAdminOrder(
  order: Prisma.OrderGetPayload<{ include: { items: true } }>
): AdminOrderDTO {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    subtotal: decimalToNumber(order.subtotal),
    discountAmount: decimalToNumber(order.discountAmount),
    shippingCost: decimalToNumber(order.shippingCost),
    total: decimalToNumber(order.total),
    currency: order.currency,
    promoCodeSnapshot: order.promoCodeSnapshot,
    shippingName: order.shippingName,
    shippingPhone: order.shippingPhone,
    shippingEmail: order.shippingEmail,
    shippingAddress: order.shippingAddress,
    shippingCity: order.shippingCity,
    shippingGovernorate: order.shippingGovernorate,
    notes: order.notes,
    customerId: order.customerId,
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      productName: item.productNameSnapshot,
      productSku: item.productSkuSnapshot,
      variantLabel: item.variantLabelSnapshot,
      productImage: item.productImageSnapshot,
      unitPrice: decimalToNumber(item.unitPrice),
      quantity: item.quantity,
      lineTotal: decimalToNumber(item.lineTotal),
    })),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

adminOrdersRouter.get("/pending-count", async (_req, res, next) => {
  try {
    const pendingCount = await prisma.order.count({
      where: { status: "PENDING" },
    });
    res.json({ success: true, data: { pendingCount } });
  } catch (err) {
    next(err);
  }
});

adminOrdersRouter.get(
  "/",
  validate({ query: listQuerySchema }),
  async (req, res, next) => {
    try {
      const q = req.query as unknown as z.infer<typeof listQuerySchema>;
      const where: Prisma.OrderWhereInput = {};

      if (q.statut === "en-attente") {
        where.status = "PENDING";
      } else if (q.statut === "expediees") {
        where.status = { in: ["SHIPPED", "DELIVERED"] };
      } else if (q.statut === "retours") {
        where.status = { in: ["RETURNED", "CANCELLED"] };
      } else if (q.statut !== "all") {
        where.status = q.statut as OrderStatus;
      }

      if (q.search) {
        where.OR = [
          { orderNumber: { contains: q.search, mode: "insensitive" } },
          { shippingName: { contains: q.search, mode: "insensitive" } },
          { shippingPhone: { contains: q.search, mode: "insensitive" } },
          { shippingCity: { contains: q.search, mode: "insensitive" } },
        ];
      }

      const [total, orders, allCount, pendingCount, shippedCount, returnsCount] =
        await Promise.all([
          prisma.order.count({ where }),
          prisma.order.findMany({
            where,
            include: { items: true },
            orderBy: { createdAt: "desc" },
            skip: (q.page - 1) * q.limit,
            take: q.limit,
          }),
          prisma.order.count(),
          prisma.order.count({ where: { status: "PENDING" } }),
          prisma.order.count({ where: { status: { in: ["SHIPPED", "DELIVERED"] } } }),
          prisma.order.count({ where: { status: { in: ["RETURNED", "CANCELLED"] } } }),
        ]);

      const result: AdminOrdersListDTO = {
        items: orders.map(serializeAdminOrder),
        pagination: {
          page: q.page,
          limit: q.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / q.limit)),
        },
        counts: {
          all: allCount,
          pending: pendingCount,
          shipped: shippedCount,
          returns: returnsCount,
        },
      };

      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminOrdersRouter.patch(
  "/:id/status",
  validate({ body: updateStatusSchema }),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const body = req.body as z.infer<typeof updateStatusSchema>;

      const updated = await prisma.order.update({
        where: { id },
        data: {
          status: body.status,
          ...(body.notes !== undefined ? { notes: body.notes } : {}),
        },
        include: { items: true },
      });

      res.json({ success: true, data: serializeAdminOrder(updated) });
    } catch (err) {
      next(err);
    }
  }
);

adminOrdersRouter.get("/:id/delivery-note", async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const [order, settings] = await Promise.all([
      prisma.order.findUnique({
        where: { id },
        include: { items: true },
      }),
      prisma.siteSetting.findUnique({ where: { id: "default" } }),
    ]);

    if (!order) {
      throw new AppError(404, "ORDER_NOT_FOUND", "Commande introuvable.");
    }

    streamDeliveryNotePdf(res, order, {
      shopName: settings?.shopName ?? "El Amine Shop",
      address: settings?.address ?? "Les Berges du Lac 2, 1053 Tunis",
      phone: settings?.phone ?? "+216 71 862 410",
      email: settings?.email ?? "contact@elamineshop.tn",
    });
  } catch (err) {
    next(err);
  }
});
