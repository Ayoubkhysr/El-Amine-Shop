import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import type { AdminCustomerDTO, AdminOrderDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { decimalToNumber, roundMoney } from "../../utils/pricing";

export const adminCustomersRouter = Router();

adminCustomersRouter.use(requireAdmin);

const customersQuerySchema = z.object({
  search: z.string().trim().optional(),
});

const historyQuerySchema = z.object({
  customerId: z.string().trim().optional(),
  period: z.enum(["all", "30d", "90d", "year"]).default("all"),
  search: z.string().trim().optional(),
});

adminCustomersRouter.get(
  "/",
  validate({ query: customersQuerySchema }),
  async (req, res, next) => {
    try {
      const { search } = req.query as unknown as z.infer<typeof customersQuerySchema>;
      const where: Prisma.CustomerWhereInput = search
        ? {
            OR: [
              { fullName: { contains: search, mode: "insensitive" } },
              { phone: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
              { city: { contains: search, mode: "insensitive" } },
              { governorate: { contains: search, mode: "insensitive" } },
            ],
          }
        : {};

      const customers = await prisma.customer.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
          orders: {
            select: { total: true, status: true, createdAt: true },
            orderBy: { createdAt: "desc" },
          },
        },
      });

      const data: AdminCustomerDTO[] = customers.map((c) => {
        const validOrders = c.orders.filter(
          (o) => o.status !== "CANCELLED" && o.status !== "RETURNED"
        );
        const totalSpent = roundMoney(
          validOrders.reduce((sum, o) => sum + decimalToNumber(o.total), 0)
        );
        return {
          id: c.id,
          fullName: c.fullName,
          phone: c.phone,
          email: c.email,
          address: c.address,
          city: c.city,
          governorate: c.governorate,
          orderCount: c.orders.length,
          totalSpent,
          lastOrderAt: c.orders[0]?.createdAt.toISOString() ?? null,
          createdAt: c.createdAt.toISOString(),
        };
      });

      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

adminCustomersRouter.get(
  "/history",
  validate({ query: historyQuerySchema }),
  async (req, res, next) => {
    try {
      const { customerId, period, search } =
        req.query as unknown as z.infer<typeof historyQuerySchema>;

      const where: Prisma.OrderWhereInput = {};
      if (customerId) {
        where.customerId = customerId;
      }

      if (period !== "all") {
        const since = new Date();
        if (period === "30d") since.setDate(since.getDate() - 30);
        else if (period === "90d") since.setDate(since.getDate() - 90);
        else if (period === "year") since.setFullYear(since.getFullYear() - 1);
        where.createdAt = { gte: since };
      }

      if (search) {
        where.OR = [
          { orderNumber: { contains: search, mode: "insensitive" } },
          { shippingName: { contains: search, mode: "insensitive" } },
          { shippingPhone: { contains: search, mode: "insensitive" } },
        ];
      }

      const orders = await prisma.order.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      });

      const data: AdminOrderDTO[] = orders.map((order) => ({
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
      }));

      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);
