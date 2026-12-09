import { Router } from "express";
import { z } from "zod";
import type {
  AdminSalesReportDTO,
  AdminTopProductsReportDTO,
} from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { decimalToNumber, roundMoney } from "../../utils/pricing";

export const adminReportsRouter = Router();

adminReportsRouter.use(requireAdmin);

const MONTH_LABELS = [
  "Janv.",
  "Févr.",
  "Mars",
  "Avr.",
  "Mai",
  "Juin",
  "Juil.",
  "Août",
  "Sept.",
  "Oct.",
  "Nov.",
  "Déc.",
];

const salesQuerySchema = z.object({
  year: z.coerce.number().int().min(2020).max(2100).optional(),
});

adminReportsRouter.get(
  "/sales",
  validate({ query: salesQuerySchema }),
  async (req, res, next) => {
    try {
      const q = req.query as unknown as z.infer<typeof salesQuerySchema>;
      const targetYear = q.year ?? new Date().getFullYear();

      const [settings, orders] = await Promise.all([
        prisma.siteSetting.findUnique({ where: { id: "default" } }),
        prisma.order.findMany({
          where: { status: { notIn: ["CANCELLED", "RETURNED"] } },
          include: { items: { select: { quantity: true } } },
        }),
      ]);

      const yearsSet = new Set<number>([new Date().getFullYear(), targetYear]);
      for (const o of orders) {
        yearsSet.add(o.createdAt.getFullYear());
      }
      const availableYears = Array.from(yearsSet).sort((a, b) => b - a);

      const yearOrders = orders.filter((o) => o.createdAt.getFullYear() === targetYear);

      const monthlyBuckets = Array.from({ length: 12 }, (_, idx) => ({
        month: idx + 1,
        label: MONTH_LABELS[idx],
        revenue: 0,
        ordersCount: 0,
        itemsSold: 0,
        averageBasket: 0,
      }));

      for (const order of yearOrders) {
        const mIdx = order.createdAt.getMonth();
        const bucket = monthlyBuckets[mIdx];
        bucket.revenue = roundMoney(bucket.revenue + decimalToNumber(order.total));
        bucket.ordersCount += 1;
        bucket.itemsSold += order.items.reduce((s, it) => s + it.quantity, 0);
      }

      for (const bucket of monthlyBuckets) {
        bucket.averageBasket =
          bucket.ordersCount > 0 ? roundMoney(bucket.revenue / bucket.ordersCount) : 0;
      }

      const totalRevenue = roundMoney(
        yearOrders.reduce((sum, o) => sum + decimalToNumber(o.total), 0)
      );
      const totalOrders = yearOrders.length;
      const deliveredOrders = yearOrders.filter((o) => o.status === "DELIVERED").length;
      const averageBasket =
        totalOrders > 0 ? roundMoney(totalRevenue / totalOrders) : 0;

      const dto: AdminSalesReportDTO = {
        year: targetYear,
        availableYears,
        currency: settings?.currency ?? "TND",
        locale: settings?.locale ?? "fr-TN",
        kpis: {
          totalRevenue,
          totalOrders,
          averageBasket,
          deliveredOrders,
        },
        monthly: monthlyBuckets,
      };

      res.json({ success: true, data: dto });
    } catch (err) {
      next(err);
    }
  }
);

adminReportsRouter.get("/top-products", async (_req, res, next) => {
  try {
    const [settings, orderItems] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { id: "default" } }),
      prisma.orderItem.findMany({
        where: {
          order: { status: { notIn: ["CANCELLED", "RETURNED"] } },
        },
        select: {
          productId: true,
          productNameSnapshot: true,
          productSkuSnapshot: true,
          quantity: true,
          lineTotal: true,
        },
      }),
    ]);

    const agg = new Map<
      string,
      {
        productId: string | null;
        name: string;
        sku: string;
        unitsSold: number;
        revenue: number;
      }
    >();

    for (const item of orderItems) {
      const key = item.productId ?? item.productSkuSnapshot;
      const current = agg.get(key);
      const rev = decimalToNumber(item.lineTotal);
      if (current) {
        current.unitsSold += item.quantity;
        current.revenue = roundMoney(current.revenue + rev);
      } else {
        agg.set(key, {
          productId: item.productId,
          name: item.productNameSnapshot,
          sku: item.productSkuSnapshot,
          unitsSold: item.quantity,
          revenue: rev,
        });
      }
    }

    const sorted = Array.from(agg.values()).sort(
      (a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold
    );

    const totalRevenue = roundMoney(sorted.reduce((s, x) => s + x.revenue, 0));
    const totalUnits = sorted.reduce((s, x) => s + x.unitsSold, 0);

    const dto: AdminTopProductsReportDTO = {
      currency: settings?.currency ?? "TND",
      locale: settings?.locale ?? "fr-TN",
      totalRevenue,
      totalUnits,
      items: sorted.slice(0, 10).map((item) => ({
        ...item,
        sharePercent:
          totalRevenue > 0 ? Math.round((item.revenue / totalRevenue) * 1000) / 10 : 0,
      })),
    };

    res.json({ success: true, data: dto });
  } catch (err) {
    next(err);
  }
});
