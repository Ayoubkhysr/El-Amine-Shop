import fs from "node:fs";
import path from "node:path";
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
    margin: 45,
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

  const ink = "#2B1B0E";
  const bronze = "#8A5A24";
  const muted = "#6B5744";
  const line = "#E9DFD1";
  const cream = "#FFFBF4";

  // Header with logo if available
  const logoCandidates = [
    path.resolve(process.cwd(), "../frontend/public/images/logo.png"),
    path.resolve(process.cwd(), "public/images/logo.png"),
  ];
  const logoPath = logoCandidates.find((p) => fs.existsSync(p));

  const headerTop = 45;
  if (logoPath) {
    try {
      doc.image(logoPath, 45, headerTop, { width: 58 });
    } catch {
      // Fallback to text header
    }
  }

  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(18)
    .text(shop.shopName, logoPath ? 115 : 45, headerTop + 4);
  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(9)
    .text(shop.address, logoPath ? 115 : 45, headerTop + 26, { width: 250 })
    .text(`Tél. : ${shop.phone}  |  ${shop.email}`, logoPath ? 115 : 45, headerTop + 40);

  // Right title box
  doc
    .fillColor(bronze)
    .font("Helvetica-Bold")
    .fontSize(15)
    .text("BON DE LIVRAISON", 350, headerTop + 4, { align: "right", width: 200 });
  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(11)
    .text(`N° ${order.orderNumber}`, 350, headerTop + 25, { align: "right", width: 200 });
  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(9)
    .text(
      `Date : ${new Intl.DateTimeFormat("fr-TN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(order.createdAt)}`,
      350,
      headerTop + 41,
      { align: "right", width: 200 }
    );

  // Gold divider line
  doc
    .moveTo(45, 118)
    .lineTo(550, 118)
    .strokeColor("#D99A35")
    .lineWidth(1.5)
    .stroke();

  // Client & Delivery block
  doc.rect(45, 132, 505, 92).fillAndStroke(cream, line);
  doc
    .fillColor(bronze)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text("DESTINATAIRE / ADRESSE DE LIVRAISON", 60, 144);
  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(11)
    .text(order.shippingName, 60, 160);
  doc
    .fillColor(ink)
    .font("Helvetica")
    .fontSize(9.5)
    .text(order.shippingAddress, 60, 176, { width: 280 })
    .text(`${order.shippingCity}, ${order.shippingGovernorate}`, 60, 191)
    .text(`Téléphone : ${order.shippingPhone}`, 60, 206);

  doc
    .fillColor(bronze)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text("PAIEMENT", 360, 144);
  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(10)
    .text(
      order.paymentMethod === "COD" ? "Paiement à la livraison (COD)" : order.paymentMethod,
      360,
      160
    );
  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(13)
    .text(
      `À encaisser : ${formatMoney(decimalToNumber(order.total), order.currency)}`,
      360,
      180
    );

  if (order.notes) {
    doc
      .fillColor(muted)
      .font("Helvetica-Oblique")
      .fontSize(8.5)
      .text(`Note : ${order.notes}`, 360, 202, { width: 175 });
  }

  // Items Table Header
  let y = 246;
  doc.rect(45, y, 505, 24).fill(ink);
  doc
    .fillColor("#FFFBF4")
    .font("Helvetica-Bold")
    .fontSize(9)
    .text("ARTICLE", 55, y + 7, { width: 230 })
    .text("RÉF.", 290, y + 7, { width: 75 })
    .text("QTÉ", 370, y + 7, { width: 35, align: "center" })
    .text("P.U.", 410, y + 7, { width: 65, align: "right" })
    .text("TOTAL", 480, y + 7, { width: 60, align: "right" });

  y += 24;

  for (let i = 0; i < order.items.length; i++) {
    const item = order.items[i];
    const rowHeight = item.variantLabelSnapshot ? 34 : 26;

    if (y + rowHeight > 690) {
      doc.addPage();
      y = 50;
    }

    if (i % 2 === 1) {
      doc.rect(45, y, 505, rowHeight).fill("#FAF6EE");
    }

    doc
      .fillColor(ink)
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .text(item.productNameSnapshot, 55, y + 6, { width: 230 });

    if (item.variantLabelSnapshot) {
      doc
        .fillColor(muted)
        .font("Helvetica")
        .fontSize(8)
        .text(`Option : ${item.variantLabelSnapshot}`, 55, y + 19, { width: 230 });
    }

    doc
      .fillColor(muted)
      .font("Helvetica")
      .fontSize(8.5)
      .text(item.productSkuSnapshot, 290, y + 7, { width: 75 });

    doc
      .fillColor(ink)
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .text(String(item.quantity), 370, y + 7, { width: 35, align: "center" });

    doc
      .fillColor(ink)
      .font("Helvetica")
      .fontSize(9)
      .text(formatMoney(decimalToNumber(item.unitPrice), order.currency), 410, y + 7, {
        width: 65,
        align: "right",
      });

    doc
      .fillColor(ink)
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .text(formatMoney(decimalToNumber(item.lineTotal), order.currency), 480, y + 7, {
        width: 60,
        align: "right",
      });

    doc
      .moveTo(45, y + rowHeight)
      .lineTo(550, y + rowHeight)
      .strokeColor(line)
      .lineWidth(0.6)
      .stroke();

    y += rowHeight;
  }

  // Totals block
  y += 16;
  const totalsX = 340;
  const labelW = 120;
  const valW = 85;

  const subtotal = decimalToNumber(order.subtotal);
  const discount = decimalToNumber(order.discountAmount);
  const shipping = decimalToNumber(order.shippingCost);
  const total = decimalToNumber(order.total);

  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(9.5)
    .text("Sous-total :", totalsX, y, { width: labelW, align: "right" })
    .fillColor(ink)
    .text(formatMoney(subtotal, order.currency), totalsX + labelW + 5, y, {
      width: valW,
      align: "right",
    });

  if (discount > 0) {
    y += 16;
    doc
      .fillColor("#1E6B45")
      .font("Helvetica")
      .fontSize(9.5)
      .text(
        `Remise${order.promoCodeSnapshot ? ` (${order.promoCodeSnapshot})` : ""} :`,
        totalsX,
        y,
        { width: labelW, align: "right" }
      )
      .text(`-${formatMoney(discount, order.currency)}`, totalsX + labelW + 5, y, {
        width: valW,
        align: "right",
      });
  }

  y += 16;
  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(9.5)
    .text("Frais de livraison :", totalsX, y, { width: labelW, align: "right" })
    .fillColor(ink)
    .text(
      shipping === 0 ? "Offerte" : formatMoney(shipping, order.currency),
      totalsX + labelW + 5,
      y,
      { width: valW, align: "right" }
    );

  y += 22;
  doc.rect(totalsX, y - 4, 210, 26).fillAndStroke(cream, "#D99A35");
  doc
    .fillColor(ink)
    .font("Helvetica-Bold")
    .fontSize(11)
    .text("TOTAL À PAYER :", totalsX + 6, y + 3, { width: 112, align: "right" })
    .text(formatMoney(total, order.currency), totalsX + 120, y + 3, {
      width: 84,
      align: "right",
    });

  // Signature area
  const sigY = Math.max(y + 55, 670);
  if (sigY < 755) {
    doc.rect(45, sigY, 240, 68).strokeColor(line).lineWidth(1).stroke();
    doc
      .fillColor(bronze)
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text("CACHET / PRÉPARATEUR", 55, sigY + 8);

    doc.rect(310, sigY, 240, 68).strokeColor(line).lineWidth(1).stroke();
    doc
      .fillColor(bronze)
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text("SIGNATURE DU CLIENT (COLIS REÇU CONFORME)", 320, sigY + 8);
  }

  doc
    .fillColor(muted)
    .font("Helvetica")
    .fontSize(8)
    .text(
      `${shop.shopName} — Merci pour votre confiance.`,
      45,
      785,
      { align: "center", width: 505 }
    );

  doc.end();
}
