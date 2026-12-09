import { Router } from "express";
import type { AdminDashboardDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { requireAdmin } from "../../middleware/auth";
import { decimalToNumber, roundMoney } from "../../utils/pricing";
import { computeEffectiveStock } from "../../utils/inventory";
import { productFullInclude } from "../products/product.serializer";

export const adminDashboardRouter = Router();

adminDashboardRouter.get("/", requireAdmin, async (_req, res, next) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      settings,
      allOrders,
      recentOrders,
      totalCustomers,
      newCustomersLast30Days,
      activeProducts,
    ] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { id: "default" } }),
      prisma.order.findMany({
        select: { status: true, total: true, createdAt: true },
      }),
      prisma.order.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { items: true } },
        },
      }),
      prisma.customer.count(),
      prisma.customer.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.product.findMany({
        where: { isActive: true },
        include: productFullInclude,
      }),
    ]);

    const validOrders = allOrders.filter(
      (o) => o.status !== "CANCELLED" && o.status !== "RETURNED"
    );
    const totalRevenue = roundMoney(
      validOrders.reduce((sum, o) => sum + decimalToNumber(o.total), 0)
    );
    const revenueLast30Days = roundMoney(
      validOrders
        .filter((o) => o.createdAt >= thirtyDaysAgo)
        .reduce((sum, o) => sum + decimalToNumber(o.total), 0)
    );
    const pendingOrders = allOrders.filter((o) => o.status === "PENDING").length;

    const stockAlerts = activeProducts
      .map((product) => {
        const availableStock = computeEffectiveStock(product);
        return {
          id: product.id,
          name: product.name,
          slug: product.slug,
          sku: product.sku,
          categoryName: product.category.name,
          availableStock,
          lowStockThreshold: product.lowStockThreshold,
          isPack: product.isPack,
          imageUrl: product.images[0]?.url ?? null,
        };
      })
      .filter((p) => p.availableStock <= p.lowStockThreshold)
      .sort((a, b) => a.availableStock - b.availableStock);

    const outOfStockCount = stockAlerts.filter((p) => p.availableStock === 0).length;
    const lowStockCount = stockAlerts.length;

    const dto: AdminDashboardDTO = {
      kpis: {
        totalRevenue,
        revenueLast30Days,
        totalOrders: allOrders.length,
        pendingOrders,
        lowStockCount,
        outOfStockCount,
        newCustomersLast30Days,
        totalCustomers,
      },
      currency: settings?.currency ?? "TND",
      locale: settings?.locale ?? "fr-TN",
      recentOrders: recentOrders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        customerName: order.shippingName,
        status: order.status,
        total: decimalToNumber(order.total),
        itemCount: order._count.items,
        createdAt: order.createdAt.toISOString(),
      })),
      stockAlerts: stockAlerts.slice(0, 10),
    };

    res.json({ success: true, data: dto });
  } catch (err) {
    next(err);
  }
});
