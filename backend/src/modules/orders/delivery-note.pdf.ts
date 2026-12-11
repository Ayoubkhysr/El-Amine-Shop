import PDFDocument from "pdfkit";
import type { Response } from "express";
import type { Prisma } from "@prisma/client";
import { decimalToNumber } from "../../utils/pricing";

type OrderForPdf = Prisma.OrderGetPayload<{
  include: { items: true };
}>;

interface ShopPdfInfo {
  shopName: string;
  address: string;
  phone: string;
  email: string;
}

function formatMoney(amount: number, currency: string): string {
  return `${amount.toFixed(currency === "TND" ? 3 : 2)} ${currency}`;
}

export function streamDeliveryNotePdf(
  res: Response,
  order: OrderForPdf,
  shop: ShopPdfInfo
) {
  const doc = new PDFDocument({
    size: "A4",
    margin: 48,
    info: {
      Title: `Bon de livraison ${order.orderNumber} - ${shop.shopName}`,
      Author: shop.shopName,
    },
  });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `inline; filename="bon-de-livraison-${order.orderNumber}.pdf"`
  );

  doc.pipe(res);

  const left = 48;
  const right = 547;
  const width = right - left;

  const ink = "#1F1A17";
  const muted = "#6B625B";
  const accent = "#8A5A24";
  const hairline = "#E2DAD0";

  const formattedDate = new Intl.DateTimeFormat("fr-TN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(order.createdAt);

  // --- Clean Minimal Header ---
  let y = 48;
  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(17)
    .text(shop.shopName, left, y, { width: 290 });

  doc
    .fillColor(accent)
    .font("Helvetica-Bold")
    .fontSize(13)
    .text("BON DE LIVRAISON", 340, y + 2, { width: right - 340, align: "right" });

  y += 22;
  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(9)
    .text(shop.address, left, y, { width: 290 });
  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(10)
    .text(`N° ${order.orderNumber}`, 340, y, { width: right - 340, align: "right" });

  y += 14;
  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(9)
    .text(`${shop.phone}  ·  ${shop.email}`, left, y, { width: 290 });
  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(9)
    .text(`Date : ${formattedDate}`, 340, y, { width: right - 340, align: "right" });

  y += 24;
  doc
    .moveTo(left, y)
    .lineTo(right, y)
    .strokeColor(hairline)
    .lineWidth(1)
    .stroke();

  // --- Client & Payment Info (No heavy boxes, airy two-column layout) ---
  y += 18;
  const infoStartY = y;

  doc
    .fillColor(muted)
    .font("Helvetica-Bold")
    .fontSize(8)
    .text("CLIENT", left, y);

  y += 13;
  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(10.5)
    .text(order.shippingName, left, y, { width: 270 });

  y += 15;
  doc
    .fillColor(ink)
    .font("Helvetica")
    .fontSize(9.5)
    .text(order.shippingAddress, left, y, { width: 270 });

  y += 14;
  doc.text(`${order.shippingCity}, ${order.shippingGovernorate}`, left, y, { width: 270 });

  y += 14;
  doc
    .fillColor(muted)
    .text(`Tél. : ${order.shippingPhone}`, left, y, { width: 270 });

  // Right column: Payment & Notes
  let rightY = infoStartY;
  doc
    .fillColor(muted)
    .font("Helvetica-Bold")
    .fontSize(8)
    .text("PAIEMENT", 345, rightY);

  rightY += 13;
  doc
    .fillColor(ink)
    .font("Helvetica")
    .fontSize(9.5)
    .text(
      order.paymentMethod === "COD" ? "Paiement à la livraison" : order.paymentMethod,
      345,
      rightY,
      { width: right - 345 }
    );

  if (order.notes) {
    rightY += 18;
    doc
      .fillColor(muted)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text("NOTE", 345, rightY);
    rightY += 12;
    doc
      .fillColor(muted)
      .font("Helvetica")
      .fontSize(9)
      .text(order.notes, 345, rightY, { width: right - 345 });
  }

  y = Math.max(y, rightY) + 28;

  // --- Clean Minimal Items Table (White background, thin rules) ---
  const drawTableHeader = (topY: number) => {
    doc
      .moveTo(left, topY)
      .lineTo(right, topY)
      .strokeColor(ink)
      .lineWidth(0.9)
      .stroke();

    doc
      .fillColor(muted)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text("ARTICLE", left, topY + 7, { width: 245 })
      .text("RÉF.", 300, topY + 7, { width: 70 })
      .text("QTÉ", 375, topY + 7, { width: 32, align: "center" })
      .text("P.U.", 412, topY + 7, { width: 65, align: "right" })
      .text("TOTAL", 482, topY + 7, { width: 65, align: "right" });

    doc
      .moveTo(left, topY + 22)
      .lineTo(right, topY + 22)
      .strokeColor(hairline)
      .lineWidth(0.8)
      .stroke();

    return topY + 22;
  };

  y = drawTableHeader(y);

  for (const item of order.items) {
    const rowHeight = item.variantLabelSnapshot ? 34 : 24;

    if (y + rowHeight > 690) {
      doc.addPage();
      y = drawTableHeader(48);
    }

    doc
      .fillColor(ink)
      .font("Helvetica")
      .fontSize(9.5)
      .text(item.productNameSnapshot, left, y + 7, { width: 245 });

    if (item.variantLabelSnapshot) {
      doc
        .fillColor(muted)
        .font("Helvetica")
        .fontSize(8)
        .text(item.variantLabelSnapshot, left, y + 19, { width: 245 });
    }

    doc
      .fillColor(muted)
      .font("Helvetica")
      .fontSize(8.5)
      .text(item.productSkuSnapshot, 300, y + 7, { width: 70 });

    doc
      .fillColor(ink)
      .font("Helvetica")
      .fontSize(9.5)
      .text(String(item.quantity), 375, y + 7, { width: 32, align: "center" });

    doc
      .fillColor(ink)
      .font("Helvetica")
      .fontSize(9)
      .text(formatMoney(decimalToNumber(item.unitPrice), order.currency), 412, y + 7, {
        width: 65,
        align: "right",
      });

    doc
      .fillColor(ink)
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .text(formatMoney(decimalToNumber(item.lineTotal), order.currency), 482, y + 7, {
        width: 65,
        align: "right",
      });

    doc
      .moveTo(left, y + rowHeight)
      .lineTo(right, y + rowHeight)
      .strokeColor(hairline)
      .lineWidth(0.5)
      .stroke();

    y += rowHeight;
  }

  // --- Clean Totals Block ---
  y += 16;
  const labelX = 355;
  const labelW = 105;
  const valX = 465;
  const valW = right - valX;

  const subtotal = decimalToNumber(order.subtotal);
  const discount = decimalToNumber(order.discountAmount);
  const shipping = decimalToNumber(order.shippingCost);
  const total = decimalToNumber(order.total);

  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(9.5)
    .text("Sous-total", labelX, y, { width: labelW, align: "right" })
    .fillColor(ink)
    .text(formatMoney(subtotal, order.currency), valX, y, { width: valW, align: "right" });

  if (discount > 0) {
    y += 16;
    doc
      .fillColor(muted)
      .font("Helvetica")
      .fontSize(9.5)
      .text(
        `Remise${order.promoCodeSnapshot ? ` (${order.promoCodeSnapshot})` : ""}`,
        labelX,
        y,
        { width: labelW, align: "right" }
      )
      .fillColor(ink)
      .text(`-${formatMoney(discount, order.currency)}`, valX, y, {
        width: valW,
        align: "right",
      });
  }

  y += 16;
  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(9.5)
    .text("Livraison", labelX, y, { width: labelW, align: "right" })
    .fillColor(ink)
    .text(shipping === 0 ? "Offerte" : formatMoney(shipping, order.currency), valX, y, {
      width: valW,
      align: "right",
    });

  y += 18;
  doc
    .moveTo(labelX, y)
    .lineTo(right, y)
    .strokeColor(ink)
    .lineWidth(0.9)
    .stroke();

  y += 9;
  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(11)
    .text("Total à payer", labelX, y, { width: labelW, align: "right" })
    .text(formatMoney(total, order.currency), valX, y, { width: valW, align: "right" });

  // --- Simple Signature Line (Shop only) ---
  const sigY = Math.max(y + 70, 710);
  if (sigY < 765) {
    doc
      .fillColor(muted)
      .font("Helvetica")
      .fontSize(8.5)
      .text("Signature boutique", left, sigY);

    doc
      .moveTo(left, sigY + 34)
      .lineTo(240, sigY + 34)
      .strokeColor(hairline)
      .lineWidth(0.8)
      .stroke();
  }

  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(8)
    .text(`${shop.shopName} — Merci pour votre confiance.`, left, 785, {
      align: "center",
      width,
    });

  doc.end();
}
