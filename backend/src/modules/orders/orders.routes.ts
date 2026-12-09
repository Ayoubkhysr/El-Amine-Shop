import { Router } from "express";
import { z } from "zod";
import type { OrderConfirmationDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { validate } from "../../middleware/validate";
import { orderRateLimiter } from "../../middleware/rate-limit";
import { AppError } from "../../middleware/error-handler";
import { decimalToNumber } from "../../utils/pricing";
import { computeServerCheckout } from "./order-pricing.service";

export const ordersRouter = Router();

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().nullable().optional(),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1, "Votre panier est vide."),
  promoCode: z.string().trim().max(40).nullable().optional(),
  paymentMethod: z.enum(["COD"]).default("COD"),
  shippingName: z
    .string()
    .trim()
    .min(3, "Veuillez saisir votre nom complet.")
    .max(120),
  shippingPhone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{8,20}$/, "Veuillez saisir un numéro de téléphone valide."),
  shippingEmail: z
    .string()
    .trim()
    .email("Adresse email invalide.")
    .or(z.literal(""))
    .nullable()
    .optional(),
  shippingAddress: z
    .string()
    .trim()
    .min(5, "Veuillez saisir votre adresse complète.")
    .max(250),
  shippingCity: z.string().trim().min(2, "Veuillez saisir votre ville.").max(100),
  shippingGovernorate: z
    .string()
    .trim()
    .min(2, "Veuillez choisir un gouvernorat.")
    .max(80),
  notes: z.string().trim().max(500).nullable().optional(),
});

const receiptQuerySchema = z.object({
  token: z.string().uuid("Lien de confirmation invalide."),
});

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, " ").trim();
}

ordersRouter.post(
  "/",
  orderRateLimiter,
  validate({ body: createOrderSchema }),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof createOrderSchema>;
      const cleanPhone = normalizePhone(body.shippingPhone);
      const cleanEmail = body.shippingEmail?.trim() || null;

      const orderResult = await prisma.$transaction(async (tx) => {
        const computed = await computeServerCheckout(tx, {
          items: body.items,
          promoCode: body.promoCode,
          governorate: body.shippingGovernorate,
        });

        // 1. Atomic stock deductions (prevents overselling under concurrency)
        for (const [productId, qty] of computed.productDeductions.entries()) {
          const updated = await tx.product.updateMany({
            where: { id: productId, stock: { gte: qty } },
            data: { stock: { decrement: qty } },
          });
          if (updated.count === 0) {
            throw new AppError(
              409,
              "INSUFFICIENT_STOCK",
              "Un article vient d'être épuisé. Veuillez vérifier votre panier."
            );
          }
        }

        const touchedVariantProducts = new Set<string>();
        for (const [variantId, qty] of computed.variantDeductions.entries()) {
          const updated = await tx.productVariant.updateMany({
            where: { id: variantId, stock: { gte: qty } },
            data: { stock: { decrement: qty } },
          });
          if (updated.count === 0) {
            throw new AppError(
              409,
              "INSUFFICIENT_STOCK",
              "Une option sélectionnée vient d'être épuisée. Veuillez actualiser votre panier."
            );
          }
          const v = await tx.productVariant.findUnique({
            where: { id: variantId },
            select: { productId: true },
          });
          if (v) touchedVariantProducts.add(v.productId);
        }

        // Keep aggregate Product.stock in sync for products that use variants
        for (const prodId of touchedVariantProducts) {
          const agg = await tx.productVariant.aggregate({
            where: { productId: prodId, isActive: true },
            _sum: { stock: true },
          });
          await tx.product.update({
            where: { id: prodId },
            data: { stock: agg._sum.stock ?? 0 },
          });
        }

        // 2. Increment salesCount for purchased products
        for (const line of computed.lines) {
          await tx.product.update({
            where: { id: line.product.id },
            data: { salesCount: { increment: line.quantity } },
          });
        }

        // 3. Atomic promo usage increment
        if (computed.promo) {
          const promoUpdate = await tx.promoCode.updateMany({
            where: {
              id: computed.promo.id,
              isActive: true,
              ...(computed.promo.maxUses !== null
                ? { usedCount: { lt: computed.promo.maxUses } }
                : {}),
            },
            data: { usedCount: { increment: 1 } },
          });
          if (promoUpdate.count === 0) {
            throw new AppError(
              409,
              "PROMO_EXHAUSTED",
              "Ce code promo n'est plus disponible."
            );
          }
        }

        // 4. Upsert customer record for CRM & purchase history
        const customer = await tx.customer.upsert({
          where: { phone: cleanPhone },
          update: {
            fullName: body.shippingName,
            email: cleanEmail ?? undefined,
            address: body.shippingAddress,
            city: body.shippingCity,
            governorate: body.shippingGovernorate,
          },
          create: {
            fullName: body.shippingName,
            phone: cleanPhone,
            email: cleanEmail,
            address: body.shippingAddress,
            city: body.shippingCity,
            governorate: body.shippingGovernorate,
          },
        });

        // 5. Generate readable sequential orderNumber (ALM-YYYY-XXXX)
        const year = new Date().getFullYear();
        const existingCount = await tx.order.count();
        const orderNumber = `ALM-${year}-${String(existingCount + 1).padStart(4, "0")}`;

        const createdOrder = await tx.order.create({
          data: {
            orderNumber,
            customerId: customer.id,
            status: "PENDING",
            paymentMethod: body.paymentMethod,
            subtotal: computed.subtotal,
            discountAmount: computed.discountAmount,
            shippingCost: computed.shippingCost,
            total: computed.total,
            currency: computed.currency,
            promoCodeId: computed.promo?.id ?? null,
            promoCodeSnapshot: computed.promo?.code ?? null,
            shippingZoneId: computed.deliveryZone?.id ?? null,
            shippingName: body.shippingName,
            shippingPhone: cleanPhone,
            shippingEmail: cleanEmail,
            shippingAddress: body.shippingAddress,
            shippingCity: body.shippingCity,
            shippingGovernorate: body.shippingGovernorate,
            notes: body.notes?.trim() || null,
            items: {
              create: computed.lines.map((line) => ({
                productId: line.product.id,
                variantId: line.variantId,
                productNameSnapshot: line.product.name,
                productSkuSnapshot: line.sku,
                variantLabelSnapshot: line.variantLabel,
                productImageSnapshot: line.imageUrl,
                unitPrice: line.unitPrice,
                quantity: line.quantity,
                lineTotal: line.lineTotal,
              })),
            },
          },
          include: {
            items: true,
            shippingZone: { select: { estimatedDays: true } },
          },
        });

        return createdOrder;
      });

      const dto: OrderConfirmationDTO = {
        id: orderResult.id,
        orderNumber: orderResult.orderNumber,
        receiptToken: orderResult.receiptToken,
        status: orderResult.status,
        paymentMethod: orderResult.paymentMethod,
        subtotal: decimalToNumber(orderResult.subtotal),
        discountAmount: decimalToNumber(orderResult.discountAmount),
        shippingCost: decimalToNumber(orderResult.shippingCost),
        total: decimalToNumber(orderResult.total),
        currency: orderResult.currency,
        promoCodeSnapshot: orderResult.promoCodeSnapshot,
        shippingName: orderResult.shippingName,
        shippingPhone: orderResult.shippingPhone,
        shippingEmail: orderResult.shippingEmail,
        shippingAddress: orderResult.shippingAddress,
        shippingCity: orderResult.shippingCity,
        shippingGovernorate: orderResult.shippingGovernorate,
        estimatedDays: orderResult.shippingZone?.estimatedDays ?? null,
        notes: orderResult.notes,
        items: orderResult.items.map((item) => ({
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
        createdAt: orderResult.createdAt.toISOString(),
      };

      res.status(201).json({ success: true, data: dto });
    } catch (err) {
      next(err);
    }
  }
);

ordersRouter.get(
  "/:orderNumber",
  validate({ query: receiptQuerySchema }),
  async (req, res, next) => {
    try {
      const orderNumber = String(req.params.orderNumber);
      const token = String(req.query.token);

      const order = await prisma.order.findFirst({
        where: { orderNumber, receiptToken: token },
        include: {
          items: true,
          shippingZone: { select: { estimatedDays: true } },
        },
      });

      if (!order) {
        throw new AppError(404, "ORDER_NOT_FOUND", "Commande introuvable.");
      }

      const dto: OrderConfirmationDTO = {
        id: order.id,
        orderNumber: order.orderNumber,
        receiptToken: order.receiptToken,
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
        estimatedDays: order.shippingZone?.estimatedDays ?? null,
        notes: order.notes,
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
      };

      res.json({ success: true, data: dto });
    } catch (err) {
      next(err);
    }
  }
);
