import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import { AttributeType, PackStockMode, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type MotifType = "cuisine" | "decor" | "gift" | "kids" | "pack" | "banner" | "atelier";

interface AssetSpec {
  filename: string;
  width: number;
  height: number;
  bgStart: string;
  bgEnd: string;
  accent: string;
  title: string;
  subtitle: string;
  motif: MotifType;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function slugifyAttr(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildStudioSvg(spec: AssetSpec): string {
  const { width, height, bgStart, bgEnd, accent, title, subtitle, motif } = spec;
  const cx = Math.round(width / 2);
  const cy = Math.round(height * 0.43);

  let motifSvg = "";
  if (motif === "cuisine") {
    motifSvg = `
      <rect x="${cx - 46}" y="${cy - 135}" width="92" height="26" rx="8" fill="url(#goldGrad)" stroke="#8A5A24" stroke-width="1.5"/>
      <rect x="${cx - 64}" y="${cy - 109}" width="128" height="218" rx="22" fill="#FFFFFF" fill-opacity="0.92" stroke="${accent}" stroke-width="2"/>
      <path d="M ${cx + 64} ${cy - 55} C ${cx + 108} ${cy - 55}, ${cx + 108} ${cy + 35}, ${cx + 64} ${cy + 35}" fill="none" stroke="${accent}" stroke-width="8" stroke-linecap="round"/>
      <line x1="${cx - 38}" y1="${cy - 12}" x2="${cx + 38}" y2="${cy - 12}" stroke="#EBDDC8" stroke-width="2"/>
      <line x1="${cx - 26}" y1="${cy + 14}" x2="${cx + 26}" y2="${cy + 14}" stroke="${accent}" stroke-width="1.5"/>
    `;
  } else if (motif === "decor") {
    motifSvg = `
      <ellipse cx="${cx}" cy="${cy - 105}" rx="34" ry="12" fill="#FFFBF4" stroke="${accent}" stroke-width="1.8"/>
      <path d="M ${cx - 34} ${cy - 105} C ${cx - 34} ${cy - 55}, ${cx - 88} ${cy - 20}, ${cx - 72} ${cy + 82} C ${cx - 62} ${cy + 112}, ${cx + 62} ${cy + 112}, ${cx + 72} ${cy + 82} C ${cx + 88} ${cy - 20}, ${cx + 34} ${cy - 55}, ${cx + 34} ${cy - 105} Z" fill="#FFFFFF" fill-opacity="0.93" stroke="${accent}" stroke-width="2"/>
      <path d="M ${cx} ${cy - 105} C ${cx - 6} ${cy - 150}, ${cx - 36} ${cy - 165}, ${cx - 48} ${cy - 145}" fill="none" stroke="#8A5A24" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M ${cx} ${cy - 105} C ${cx + 10} ${cy - 158}, ${cx + 42} ${cy - 170}, ${cx + 50} ${cy - 142}" fill="none" stroke="#D99A35" stroke-width="2.2" stroke-linecap="round"/>
    `;
  } else if (motif === "gift") {
    motifSvg = `
      <rect x="${cx - 88}" y="${cy - 98}" width="176" height="196" rx="14" fill="#FFFFFF" fill-opacity="0.95" stroke="${accent}" stroke-width="2"/>
      <rect x="${cx - 66}" y="${cy - 76}" width="132" height="152" rx="8" fill="#FFFBF4" stroke="#EBDDC8" stroke-width="1.4"/>
      <circle cx="${cx}" cy="${cy - 12}" r="26" fill="url(#goldGrad)" fill-opacity="0.22" stroke="${accent}" stroke-width="1.6"/>
      <path d="M ${cx - 10} ${cy - 12} L ${cx} ${cy - 22} L ${cx + 10} ${cy - 12} L ${cx} ${cy - 2} Z" fill="${accent}"/>
      <line x1="${cx - 36}" y1="${cy + 36}" x2="${cx + 36}" y2="${cy + 36}" stroke="${accent}" stroke-width="1.4"/>
    `;
  } else if (motif === "kids") {
    motifSvg = `
      <circle cx="${cx}" cy="${cy - 14}" r="88" fill="#FFFFFF" fill-opacity="0.93" stroke="${accent}" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy - 14}" r="66" fill="#FFFBF4" stroke="#EBDDC8" stroke-width="1.4"/>
      <path d="M ${cx + 14} ${cy - 54} A 40 40 0 1 0 ${cx + 14} ${cy + 26} A 30 30 0 1 1 ${cx + 14} ${cy - 54} Z" fill="url(#goldGrad)"/>
      <circle cx="${cx + 28}" cy="${cy - 28}" r="5" fill="#D99A35"/>
      <circle cx="${cx + 38}" cy="${cy - 6}" r="3.5" fill="#F7AE41"/>
    `;
  } else if (motif === "pack") {
    motifSvg = `
      <rect x="${cx - 112}" y="${cy - 92}" width="224" height="36" rx="7" fill="#FFFBF4" stroke="${accent}" stroke-width="2"/>
      <rect x="${cx - 100}" y="${cy - 56}" width="200" height="158" rx="9" fill="#FFFFFF" fill-opacity="0.95" stroke="${accent}" stroke-width="2"/>
      <rect x="${cx - 13}" y="${cy - 92}" width="26" height="194" fill="url(#goldGrad)" fill-opacity="0.88"/>
      <rect x="${cx - 100}" y="${cy + 12}" width="200" height="22" fill="url(#goldGrad)" fill-opacity="0.88"/>
      <circle cx="${cx - 22}" cy="${cy - 106}" r="16" fill="none" stroke="${accent}" stroke-width="3"/>
      <circle cx="${cx + 22}" cy="${cy - 106}" r="16" fill="none" stroke="${accent}" stroke-width="3"/>
    `;
  } else {
    motifSvg = `
      <circle cx="${Math.round(width * 0.78)}" cy="${Math.round(height * 0.5)}" r="${Math.round(height * 0.36)}" fill="none" stroke="${accent}" stroke-opacity="0.34" stroke-width="1.5"/>
      <circle cx="${Math.round(width * 0.78)}" cy="${Math.round(height * 0.5)}" r="${Math.round(height * 0.24)}" fill="url(#goldGrad)" fill-opacity="0.16" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.2"/>
      <rect x="${Math.round(width * 0.71)}" y="${Math.round(height * 0.25)}" width="${Math.round(width * 0.14)}" height="${Math.round(height * 0.5)}" rx="16" fill="#FFFFFF" fill-opacity="0.82" stroke="${accent}" stroke-width="1.8"/>
    `;
  }

  const trimmedTitle = title.length > 34 ? `${title.slice(0, 32)}…` : title;
  const textY = motif === "banner" || motif === "atelier" ? Math.round(height * 0.83) : Math.round(height * 0.81);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bgStart}"/>
      <stop offset="100%" stop-color="${bgEnd}"/>
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F7AE41"/>
      <stop offset="55%" stop-color="#D99A35"/>
      <stop offset="100%" stop-color="#8A5A24"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>
  <rect x="20" y="20" width="${width - 40}" height="${height - 40}" fill="none" stroke="#EBDDC8" stroke-width="1.2"/>
  ${motifSvg}
  <text x="${cx}" y="${textY}" text-anchor="middle" font-family="Georgia, serif" font-size="${motif === "banner" ? 30 : 23}" fill="#2B1B0E" letter-spacing="0.6">${escapeXml(trimmedTitle)}</text>
  <text x="${cx}" y="${textY + 28}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" fill="#8A5A24" letter-spacing="2">${escapeXml(subtitle.toUpperCase())}</text>
</svg>`;
}

async function generateWebpAsset(uploadsDir: string, spec: AssetSpec): Promise<string> {
  const outPath = path.join(uploadsDir, spec.filename);
  const svg = buildStudioSvg(spec);
  await sharp(Buffer.from(svg)).webp({ quality: 85 }).toFile(outPath);
  return `/uploads/seed/${spec.filename}`;
}

interface VariantSeed {
  sku: string;
  label: string;
  color?: string;
  colorHex?: string;
  size?: string;
  priceOverride?: number;
  stock: number;
}

interface ProductSeed {
  key: string;
  subCategorySlug: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  lowStockThreshold?: number;
  isFeatured?: boolean;
  salesCount: number;
  motif: MotifType;
  variants?: VariantSeed[];
  attributes: Array<{ type: AttributeType; value: string }>;
  secondaryLabel?: string;
}

interface PackSeed {
  subCategorySlug: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  price: number;
  packStockMode: PackStockMode;
  dedicatedStock?: number;
  isFeatured?: boolean;
  salesCount: number;
  components: Array<{ productKey: string; quantity: number }>;
  attributes: Array<{ type: AttributeType; value: string }>;
}

async function main() {
  const uploadsDir = path.resolve(process.cwd(), process.env.UPLOADS_DIR || "./uploads", "seed");
  await fs.mkdir(uploadsDir, { recursive: true });

  console.log("[seed] Cleaning existing seed data...");
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.review.deleteMany();
  await prisma.packItem.deleteMany();
  await prisma.productAttribute.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.categoryOffer.deleteMany();
  await prisma.category.deleteMany();
  await prisma.promoCode.deleteMany();
  await prisma.banner.deleteMany();
  await prisma.staticPage.deleteMany();
  await prisma.store.deleteMany();
  await prisma.deliveryZone.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.siteSetting.deleteMany();
  await prisma.user.deleteMany();

  // 1. Admin User
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@elamineshop.tn").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMeAdmin!2026";
  const adminName = process.env.ADMIN_NAME || "Direction El Amine";

  await prisma.user.create({
    data: {
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      fullName: adminName,
      role: "ADMIN",
    },
  });

  // 2. Editorial & Banner Assets
  console.log("[seed] Generating studio WebP assets...");
  const [
    banner1Url,
    banner2Url,
    banner3Url,
    promoBannerUrl,
    aboutAtelierUrl,
    imgGammeCuisine,
    imgGammeDecor,
    imgGammeCadeaux,
    imgGammeEnfants,
    imgGammePacks,
  ] = await Promise.all([
    generateWebpAsset(uploadsDir, {
      filename: "banner-maison.webp",
      width: 1600,
      height: 760,
      bgStart: "#FFFBF4",
      bgEnd: "#F3E4CA",
      accent: "#D99A35",
      title: "El Amine Shop",
      subtitle: "Décoration, Cuisine Nomade & Art d'Offrir",
      motif: "banner",
    }),
    generateWebpAsset(uploadsDir, {
      filename: "banner-packs.webp",
      width: 1600,
      height: 760,
      bgStart: "#FFFFFF",
      bgEnd: "#F5EAD6",
      accent: "#8A5A24",
      title: "Packs Thématiques",
      subtitle: "Mouled • Mariage • Saint-Valentin • Naissance",
      motif: "banner",
    }),
    generateWebpAsset(uploadsDir, {
      filename: "banner-enfants.webp",
      width: 1600,
      height: 760,
      bgStart: "#FFFDF9",
      bgEnd: "#F1E3CC",
      accent: "#D99A35",
      title: "Univers Enfants & Cadeaux",
      subtitle: "Veilleuses, Jeux Éducatifs & Créations Personnalisées",
      motif: "banner",
    }),
    generateWebpAsset(uploadsDir, {
      filename: "promo-banner.webp",
      width: 1400,
      height: 560,
      bgStart: "#FFFBF4",
      bgEnd: "#EAD6B5",
      accent: "#8A5A24",
      title: "Offres Privilège & Packs",
      subtitle: "Coffrets Prêts à Offrir à Prix Doux",
      motif: "banner",
    }),
    generateWebpAsset(uploadsDir, {
      filename: "about-atelier.webp",
      width: 1000,
      height: 1200,
      bgStart: "#FFFBF4",
      bgEnd: "#EFE0C7",
      accent: "#D99A35",
      title: "El Amine Shop Tunis",
      subtitle: "Sélection Raffinée & Emballage Soigné",
      motif: "atelier",
    }),
    generateWebpAsset(uploadsDir, {
      filename: "gamme-cuisine-nomade.webp",
      width: 800,
      height: 1000,
      bgStart: "#FFFBF4",
      bgEnd: "#F2E4CC",
      accent: "#D99A35",
      title: "Cuisine & Nomade",
      subtitle: "Lunch Box, Thermos & Mugs",
      motif: "cuisine",
    }),
    generateWebpAsset(uploadsDir, {
      filename: "gamme-decoration-maison.webp",
      width: 800,
      height: 1000,
      bgStart: "#FFFFFF",
      bgEnd: "#F4E9D8",
      accent: "#8A5A24",
      title: "Décoration & Maison",
      subtitle: "Plantes, Tapis, Vases & Déco",
      motif: "decor",
    }),
    generateWebpAsset(uploadsDir, {
      filename: "gamme-cadeaux.webp",
      width: 800,
      height: 1000,
      bgStart: "#FFFDF9",
      bgEnd: "#F1E1C6",
      accent: "#D99A35",
      title: "Cadeaux",
      subtitle: "Peluches, Carnets & Personnalisés",
      motif: "gift",
    }),
    generateWebpAsset(uploadsDir, {
      filename: "gamme-enfants.webp",
      width: 800,
      height: 1000,
      bgStart: "#FFFFFF",
      bgEnd: "#F6ECE0",
      accent: "#8A5A24",
      title: "Enfants",
      subtitle: "Chambre, Veilleuses & Éveil",
      motif: "kids",
    }),
    generateWebpAsset(uploadsDir, {
      filename: "gamme-packs.webp",
      width: 800,
      height: 1000,
      bgStart: "#FFFBF4",
      bgEnd: "#ECD7B6",
      accent: "#D99A35",
      title: "Packs",
      subtitle: "Mouled • Mariage • Naissance",
      motif: "pack",
    }),
  ]);

  // 3. Site Settings (Announcement bar strictly 2 calm messages, editable via CMS)
  await prisma.siteSetting.create({
    data: {
      id: "default",
      shopName: "El Amine Shop",
      tagline:
        "Maison tunisienne dédiée à la cuisine nomade, la décoration intérieure, les cadeaux personnalisés, l'univers enfants et les packs thématiques.",
      email: "contact@elamineshop.tn",
      phone: "+216 71 862 410",
      whatsapp: "+216 22 862 410",
      address: "Rue du Lac Malaren, Les Berges du Lac 2, 1053 Tunis",
      socialLinks: {
        instagram: "https://instagram.com/elamineshop.tn",
        facebook: "https://facebook.com/elamineshop.tn",
        tiktok: "https://tiktok.com/@elamineshop.tn",
      },
      currency: "TND",
      locale: "fr-TN",
      freeShippingThreshold: 150,
      defaultShippingFee: 7,
      announcementBarEnabled: true,
      announcementBarText:
        "Livraison offerte dès 150 TND d'achat | Paiement à la livraison partout en Tunisie",
      paymentMethods: [
        {
          code: "COD",
          label: "Paiement à la livraison",
          description: "Réglez en espèces à la réception de votre colis partout en Tunisie.",
          enabled: true,
        },
      ],
      aboutConfig: {
        heroTitle: "L'art d'embellir la maison et d'offrir avec justesse",
        heroSubtitle:
          "De la cuisine nomade aux chambres d'enfants, El Amine Shop réunit des objets choisis pour leur douceur, leur utilité et leur élégance durable.",
        storyTitle: "Une boutique pensée autour des moments qui comptent",
        storyParagraphs: [
          "El Amine Shop accompagne votre quotidien et vos célébrations à travers cinq univers complémentaires : Cuisine & Nomade, Décoration & Maison, Cadeaux, Enfants et Packs.",
          "Nous sélectionnons des matériaux durables — acier inoxydable 304, céramique émaillée, coton doux, bois naturel et verre borosilicate — avec une attention particulière portée aux finitions.",
          "Nos packs dédiés au Mouled, au Mariage, à la Saint-Valentin et à la Naissance sont assemblés à la main dans nos boutiques afin d'être prêts à offrir dès réception.",
        ],
        craftsmanshipQuote:
          "Chaque détail — du choix d'une matière au ruban d'un coffret — participe au plaisir d'offrir.",
        imageUrl: aboutAtelierUrl,
        pillars: [
          {
            title: "Matières fiables & durables",
            description:
              "Inox sans BPA, céramique fine, textiles certifiés et bois naturel sélectionnés pour un usage quotidien.",
          },
          {
            title: "Cadeaux & packs sur mesure",
            description:
              "Personnalisation au prénom, emballages soignés et packs thématiques à tarif avantageux.",
          },
          {
            title: "Livraison rapide en Tunisie",
            description:
              "Expédition en 24 à 72h partout en Tunisie avec paiement à la livraison et retours sous 14 jours.",
          },
        ],
      },
      promoBannerConfig: {
        title: "Célébrez chaque occasion avec nos Packs",
        subtitle:
          "Pack Mouled, Mariage, Saint-Valentin ou Naissance : des coffrets harmonieux prêts à offrir à tarif privilégié.",
        ctaLabel: "Explorer les packs",
        ctaUrl: "/gammes/packs",
        imageUrl: promoBannerUrl,
        enabled: true,
      },
    },
  });

  // 4. Delivery Zones
  const zoneTunis = await prisma.deliveryZone.create({
    data: {
      name: "Grand Tunis",
      governorates: ["Tunis", "Ariana", "Ben Arous", "Manouba"],
      fee: 7,
      freeShippingThreshold: 150,
      estimatedDays: "24h",
      isActive: true,
    },
  });

  const zoneSahel = await prisma.deliveryZone.create({
    data: {
      name: "Sahel & Cap Bon",
      governorates: ["Nabeul", "Sousse", "Monastir", "Mahdia", "Bizerte"],
      fee: 8,
      freeShippingThreshold: 150,
      estimatedDays: "24-48h",
      isActive: true,
    },
  });

  await prisma.deliveryZone.create({
    data: {
      name: "Autres gouvernorats",
      governorates: [
        "Sfax",
        "Kairouan",
        "Kasserine",
        "Sidi Bouzid",
        "Gabès",
        "Médenine",
        "Tataouine",
        "Gafsa",
        "Tozeur",
        "Kébili",
        "Béja",
        "Jendouba",
        "Le Kef",
        "Siliana",
        "Zaghouan",
      ],
      fee: 9,
      freeShippingThreshold: 150,
      estimatedDays: "48-72h",
      isActive: true,
    },
  });

  // 5. 5 Gammes & 18 Sub-categories (max 4 per gamme)
  const gammesStructure = [
    {
      name: "Cuisine & Nomade",
      slug: "cuisine-nomade",
      description:
        "Lunch box hermétiques, mugs en céramique, thermos isothermes et carafes raffinées pour la maison et vos déplacements.",
      imageUrl: imgGammeCuisine,
      sortOrder: 1,
      subCategories: [
        { name: "Lunch box", slug: "lunch-box" },
        { name: "Mugs et tasses", slug: "mugs-et-tasses" },
        { name: "Thermos et gourdes", slug: "thermos-et-gourdes" },
        { name: "Verres et carafes", slug: "verres-et-carafes" },
      ],
    },
    {
      name: "Décoration & Maison",
      slug: "decoration-maison",
      description:
        "Plantes artificielles réalistes, tapis doux, accessoires lumineux, vases et cadres dorés pour sublimer votre intérieur.",
      imageUrl: imgGammeDecor,
      sortOrder: 2,
      subCategories: [
        { name: "Plantes artificielles", slug: "plantes-artificielles" },
        { name: "Moquettes et tapis", slug: "moquettes-et-tapis" },
        { name: "Accessoires décoratifs", slug: "accessoires-decoratifs" },
        { name: "Vases et cadres", slug: "vases-et-cadres" },
      ],
    },
    {
      name: "Cadeaux",
      slug: "cadeaux",
      description:
        "Peluches tendres, carnets raffinés et créations personnalisées au prénom prêts à offrir.",
      imageUrl: imgGammeCadeaux,
      sortOrder: 3,
      subCategories: [
        { name: "Peluches et poupées", slug: "peluches-et-poupees" },
        { name: "Notebooks et carnets", slug: "notebooks-et-carnets" },
        { name: "Cadeaux personnalisés", slug: "cadeaux-personnalises" },
      ],
    },
    {
      name: "Enfants",
      slug: "enfants",
      description:
        "Décoration poétique, veilleuses apaisantes et jeux éducatifs en bois pensés pour les petits.",
      imageUrl: imgGammeEnfants,
      sortOrder: 4,
      subCategories: [
        { name: "Décoration enfants", slug: "decoration-enfants" },
        { name: "Veilleuses et lampes", slug: "veilleuses-et-lampes" },
        { name: "Jouets et jeux éducatifs", slug: "jouets-jeux-educatifs" },
      ],
    },
    {
      name: "Packs",
      slug: "packs",
      description:
        "Coffrets thématiques prêts à offrir pour le Mouled, les mariages, la Saint-Valentin et les naissances.",
      imageUrl: imgGammePacks,
      sortOrder: 5,
      subCategories: [
        { name: "Pack Mouled", slug: "pack-mouled" },
        { name: "Pack Mariage", slug: "pack-mariage" },
        { name: "Pack Saint-Valentin", slug: "pack-saint-valentin" },
        { name: "Pack Naissance", slug: "pack-naissance" },
      ],
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const gamme of gammesStructure) {
    const parent = await prisma.category.create({
      data: {
        name: gamme.name,
        slug: gamme.slug,
        description: gamme.description,
        imageUrl: gamme.imageUrl,
        sortOrder: gamme.sortOrder,
        isActive: true,
      },
    });
    categoryMap.set(parent.slug, parent.id);

    for (let i = 0; i < gamme.subCategories.length; i++) {
      const sub = gamme.subCategories[i];
      const createdSub = await prisma.category.create({
        data: {
          name: sub.name,
          slug: sub.slug,
          parentId: parent.id,
          sortOrder: i + 1,
          isActive: true,
        },
      });
      categoryMap.set(createdSub.slug, createdSub.id);
    }
  }

  // 6. 18 Realistic Standard Products cleanly mapped to the 14 non-pack sub-categories
  const standardProducts: ProductSeed[] = [
    // --- 1. Cuisine & Nomade ---
    {
      key: "lunchbox-bento",
      subCategorySlug: "lunch-box",
      name: "Lunch Box Bento Hermétique 2 Étages",
      slug: "lunch-box-bento-hermetique-2-etages",
      sku: "ALM-CUI-001",
      shortDescription: "Boîte repas compartimentée sans BPA avec couverts intégrés et joint anti-fuite.",
      description:
        "Pensée pour le bureau, l'université ou l'école, cette lunch box à deux compartiments conserve la fraîcheur de vos plats et passe au micro-ondes sans le couvercle.",
      price: 42,
      compareAtPrice: 49,
      stock: 0,
      isFeatured: true,
      salesCount: 68,
      motif: "cuisine",
      secondaryLabel: "Couverts & séparateur inclus",
      variants: [
        { sku: "ALM-CUI-001-CRM-1L", label: "Crème — 1000 ml", color: "Crème", colorHex: "#F5ECD9", size: "1000 ml", stock: 16 },
        { sku: "ALM-CUI-001-SAG-1L", label: "Sauge — 1000 ml", color: "Vert sauge", colorHex: "#9CAF9C", size: "1000 ml", stock: 12 },
        { sku: "ALM-CUI-001-ROS-1L", label: "Rose poudré — 1000 ml", color: "Rose poudré", colorHex: "#E8C5C5", size: "1000 ml", stock: 8 },
      ],
      attributes: [
        { type: "COLOR", value: "Crème" },
        { type: "COLOR", value: "Vert sauge" },
        { type: "COLOR", value: "Rose poudré" },
        { type: "MATERIAL", value: "Sans BPA & Bambou" },
        { type: "TAG", value: "Hermétique" },
      ],
    },
    {
      key: "mug-ceramique-or",
      subCategorySlug: "mugs-et-tasses",
      name: "Mug en Céramique Liseré Doré",
      slug: "mug-ceramique-lisere-dore",
      sku: "ALM-CUI-002",
      shortDescription: "Céramique mate au toucher velours rehaussée d'une anse dorée élégante.",
      description:
        "Un mug généreux au fini porcelaine crème qui sublime votre café du matin ou votre tisane du soir. Livré dans sa boîte individuelle prête à offrir.",
      price: 26,
      compareAtPrice: null,
      stock: 0,
      isFeatured: true,
      salesCount: 84,
      motif: "cuisine",
      secondaryLabel: "Céramique mate 350 ml",
      variants: [
        { sku: "ALM-CUI-002-BLC-350", label: "Blanc ivoire — 350 ml", color: "Blanc", colorHex: "#FFFFFF", size: "350 ml", stock: 24 },
        { sku: "ALM-CUI-002-NOI-350", label: "Noir mat — 350 ml", color: "Noir", colorHex: "#2B2623", size: "350 ml", stock: 14 },
        { sku: "ALM-CUI-002-ROS-350", label: "Rose poudré — 350 ml", color: "Rose poudré", colorHex: "#E8C5C5", size: "350 ml", stock: 10 },
      ],
      attributes: [
        { type: "COLOR", value: "Blanc" },
        { type: "COLOR", value: "Doré" },
        { type: "COLOR", value: "Noir" },
        { type: "MATERIAL", value: "Céramique" },
        { type: "OCCASION", value: "Saint-Valentin" },
        { type: "TAG", value: "Idée cadeau" },
      ],
    },
    {
      key: "thermos-inox-nomade",
      subCategorySlug: "thermos-et-gourdes",
      name: "Thermos Isotherme Double Paroi Inox",
      slug: "thermos-isotherme-double-paroi-inox",
      sku: "ALM-CUI-003",
      shortDescription: "Garde vos boissons chaudes 12h et fraîches 24h en acier inoxydable 304.",
      description:
        "Sa silhouette fine tient dans tous les sacs. Bouchon étanche avec finition champagne brossé et revêtement antidérapant.",
      price: 48,
      compareAtPrice: 56,
      stock: 0,
      isFeatured: true,
      salesCount: 79,
      motif: "cuisine",
      secondaryLabel: "12h chaud • 24h froid",
      variants: [
        { sku: "ALM-CUI-003-DOR-500", label: "Champagne doré — 500 ml", color: "Doré", colorHex: "#D99A35", size: "500 ml", stock: 20 },
        { sku: "ALM-CUI-003-BLC-500", label: "Blanc perle — 500 ml", color: "Blanc", colorHex: "#FBF8F3", size: "500 ml", stock: 15 },
        { sku: "ALM-CUI-003-NOI-750", label: "Noir mat — 750 ml", color: "Noir", colorHex: "#2B2623", size: "750 ml", priceOverride: 56, stock: 10 },
      ],
      attributes: [
        { type: "COLOR", value: "Doré" },
        { type: "COLOR", value: "Blanc" },
        { type: "COLOR", value: "Noir" },
        { type: "MATERIAL", value: "Acier inoxydable" },
        { type: "TAG", value: "Isotherme" },
      ],
    },
    {
      key: "gourde-verre-silicone",
      subCategorySlug: "thermos-et-gourdes",
      name: "Gourde en Verre Borosilicate & Housse Douce",
      slug: "gourde-verre-borosilicate-housse",
      sku: "ALM-CUI-004",
      shortDescription: "Bouteille d'eau graduée 650 ml avec manchon protecteur et bouchon bambou.",
      description:
        "Le verre borosilicate préserve le goût pur de votre eau sans aucune odeur. Sa gaine antidérapante protège des petits chocs au quotidien.",
      price: 34,
      stock: 0,
      salesCount: 41,
      motif: "cuisine",
      variants: [
        { sku: "ALM-CUI-004-BEI-650", label: "Beige sable — 650 ml", color: "Beige", colorHex: "#E6D7C3", size: "650 ml", stock: 18 },
        { sku: "ALM-CUI-004-SAG-650", label: "Vert sauge — 650 ml", color: "Vert sauge", colorHex: "#9CAF9C", size: "650 ml", stock: 11 },
      ],
      attributes: [
        { type: "COLOR", value: "Beige" },
        { type: "COLOR", value: "Vert sauge" },
        { type: "MATERIAL", value: "Verre" },
        { type: "TAG", value: "Sans BPA" },
      ],
    },
    {
      key: "carafe-verres-stries",
      subCategorySlug: "verres-et-carafes",
      name: "Carafe & 4 Verres Striés Ambrés",
      slug: "carafe-4-verres-stries-ambres",
      sku: "ALM-CUI-005",
      shortDescription: "Ensemble de table en verre cannelé finement teinté pour recevoir avec allure.",
      description:
        "Idéal pour les dîners en famille et les grandes occasions. Comprend une carafe 1,2 L et quatre verres assortis de 300 ml.",
      price: 78,
      compareAtPrice: 89,
      stock: 15,
      isFeatured: true,
      salesCount: 54,
      motif: "cuisine",
      secondaryLabel: "Carafe 1,2 L + 4 verres",
      attributes: [
        { type: "COLOR", value: "Doré" },
        { type: "COLOR", value: "Transparent" },
        { type: "MATERIAL", value: "Verre" },
        { type: "OCCASION", value: "Mariage" },
        { type: "OCCASION", value: "Mouled" },
      ],
    },

    // --- 2. Décoration & Maison ---
    {
      key: "olivier-artificiel",
      subCategorySlug: "plantes-artificielles",
      name: "Olivier Artificiel Réaliste en Pot Céramique",
      slug: "olivier-artificiel-realiste-pot-ceramique",
      sku: "ALM-DEC-001",
      shortDescription: "Feuillage méditerranéen au rendu naturel sans entretien, prêt à poser.",
      description:
        "Apporte une présence végétale lumineuse dans un salon, un bureau ou une entrée. Tronc texturé et feuillage soigneusement nuancé.",
      price: 119,
      compareAtPrice: 138,
      stock: 0,
      isFeatured: true,
      salesCount: 51,
      motif: "decor",
      variants: [
        { sku: "ALM-DEC-001-90", label: "Hauteur 90 cm — Pot blanc", color: "Vert olive", colorHex: "#6D7F5E", size: "90 cm", stock: 9 },
        { sku: "ALM-DEC-001-140", label: "Hauteur 140 cm — Pot crème", color: "Vert olive", colorHex: "#6D7F5E", size: "140 cm", priceOverride: 165, stock: 6 },
      ],
      attributes: [
        { type: "COLOR", value: "Vert" },
        { type: "COLOR", value: "Blanc" },
        { type: "MATERIAL", value: "Céramique" },
        { type: "OCCASION", value: "Mariage" },
      ],
    },
    {
      key: "tapis-berbere-creme",
      subCategorySlug: "moquettes-et-tapis",
      name: "Tapis Tissé Motif Berbère Crème & Sable",
      slug: "tapis-tisse-motif-berebere-creme",
      sku: "ALM-DEC-002",
      shortDescription: "Toucher moelleux à poils ras facile à aspirer, lignes géométriques intemporelles.",
      description:
        "Réchauffe instantanément un salon ou une chambre tout en conservant une atmosphère claire et apaisante.",
      price: 185,
      compareAtPrice: 215,
      stock: 0,
      salesCount: 34,
      motif: "decor",
      variants: [
        { sku: "ALM-DEC-002-120", label: "Crème — 120 × 170 cm", color: "Crème", colorHex: "#F7F1E5", size: "120×170 cm", stock: 7 },
        { sku: "ALM-DEC-002-160", label: "Crème — 160 × 230 cm", color: "Crème", colorHex: "#F7F1E5", size: "160×230 cm", priceOverride: 245, stock: 5 },
      ],
      attributes: [
        { type: "COLOR", value: "Crème" },
        { type: "COLOR", value: "Beige" },
        { type: "MATERIAL", value: "Coton" },
        { type: "OCCASION", value: "Mariage" },
      ],
    },
    {
      key: "plateau-miroir-dore",
      subCategorySlug: "accessoires-decoratifs",
      name: "Plateau Décoratif Miroir & Bordure Laiton Doré",
      slug: "plateau-decoratif-miroir-laiton-dore",
      sku: "ALM-DEC-003",
      shortDescription: "Plateau ovale raffiné pour mettre en scène bougies, parfums ou service à thé.",
      description:
        "Sa bordure fine en métal doré brossé et son fond miroir reflètent la lumière naturelle et structurent avec élégance une console ou une table basse.",
      price: 68,
      stock: 18,
      isFeatured: true,
      salesCount: 62,
      motif: "decor",
      attributes: [
        { type: "COLOR", value: "Doré" },
        { type: "MATERIAL", value: "Métal" },
        { type: "MATERIAL", value: "Verre" },
        { type: "OCCASION", value: "Mouled" },
        { type: "OCCASION", value: "Mariage" },
      ],
    },
    {
      key: "bougie-photophore-or",
      subCategorySlug: "accessoires-decoratifs",
      name: "Duo Bougie Végétale & Photophore Verre Doré",
      slug: "duo-bougie-vegetale-photophore-dore",
      sku: "ALM-DEC-004",
      shortDescription: "Cire de soja parfumée fleur d'oranger & ambre blanc, 45h de diffusion douce.",
      description:
        "Un duo lumineux qui diffuse une lueur tamisée grâce à son photophore en verre travaillé. Idéal pour créer une ambiance chaleureuse.",
      price: 46,
      compareAtPrice: 54,
      stock: 26,
      isFeatured: true,
      salesCount: 73,
      motif: "decor",
      secondaryLabel: "45h de combustion végétale",
      attributes: [
        { type: "COLOR", value: "Doré" },
        { type: "COLOR", value: "Crème" },
        { type: "MATERIAL", value: "Verre" },
        { type: "MATERIAL", value: "Cire végétale" },
        { type: "OCCASION", value: "Mouled" },
        { type: "OCCASION", value: "Saint-Valentin" },
      ],
    },
    {
      key: "horloge-murale-silencieuse",
      subCategorySlug: "accessoires-decoratifs",
      name: "Horloge Murale Silencieuse Cadran Ivoire & Or",
      slug: "horloge-murale-silencieuse-ivoire-or",
      sku: "ALM-DEC-005",
      shortDescription: "Mécanisme silencieux sans tic-tac, diamètre 35 cm, aiguilles fines dorées.",
      description:
        "Son cadran épuré offre une lecture claire tout en s'intégrant comme un véritable objet déco dans un salon ou un bureau.",
      price: 74,
      stock: 3, // Low stock alert demo
      lowStockThreshold: 5,
      salesCount: 28,
      motif: "decor",
      attributes: [
        { type: "COLOR", value: "Blanc" },
        { type: "COLOR", value: "Doré" },
        { type: "MATERIAL", value: "Métal" },
        { type: "OCCASION", value: "Mariage" },
      ],
    },
    {
      key: "vase-ceramique-arche",
      subCategorySlug: "vases-et-cadres",
      name: "Vase Sculpture Arche en Céramique Mate",
      slug: "vase-sculpture-arche-ceramique-mate",
      sku: "ALM-DEC-006",
      shortDescription: "Silhouette organique sable blanc, superbe seul ou avec fleurs séchées.",
      description:
        "Façonné en céramique grès mat légèrement texturée, ce vase devient un point focal discret sur une bibliothèque ou une table à manger.",
      price: 54,
      stock: 0,
      salesCount: 49,
      motif: "decor",
      variants: [
        { sku: "ALM-DEC-006-BLC-22", label: "Blanc sable — 22 cm", color: "Blanc", colorHex: "#FAF6EE", size: "22 cm", stock: 14 },
        { sku: "ALM-DEC-006-TER-28", label: "Beige doré — 28 cm", color: "Beige", colorHex: "#DFC8A2", size: "28 cm", priceOverride: 66, stock: 9 },
      ],
      attributes: [
        { type: "COLOR", value: "Blanc" },
        { type: "COLOR", value: "Beige" },
        { type: "MATERIAL", value: "Céramique" },
        { type: "OCCASION", value: "Mariage" },
      ],
    },
    {
      key: "cadre-photo-laiton",
      subCategorySlug: "vases-et-cadres",
      name: "Cadre Photo Double Verre Laiton Doré",
      slug: "cadre-photo-double-verre-laiton-dore",
      sku: "ALM-DEC-007",
      shortDescription: "Effet photo flottante dans un encadrement fin en métal doré.",
      description:
        "Met en valeur aussi bien un portrait de famille qu'une fleur séchée ou une calligraphie. Posable à la verticale comme à l'horizontale.",
      price: 39,
      stock: 0,
      salesCount: 44,
      motif: "decor",
      variants: [
        { sku: "ALM-DEC-007-1318", label: "Doré — 13 × 18 cm", color: "Doré", colorHex: "#D99A35", size: "13×18 cm", stock: 18 },
        { sku: "ALM-DEC-007-2025", label: "Doré — 20 × 25 cm", color: "Doré", colorHex: "#D99A35", size: "20×25 cm", priceOverride: 49, stock: 11 },
      ],
      attributes: [
        { type: "COLOR", value: "Doré" },
        { type: "MATERIAL", value: "Métal" },
        { type: "MATERIAL", value: "Verre" },
        { type: "OCCASION", value: "Mariage" },
        { type: "OCCASION", value: "Saint-Valentin" },
      ],
    },

    // --- 3. Cadeaux ---
    {
      key: "peluche-ourson-velours",
      subCategorySlug: "peluches-et-poupees",
      name: "Peluche Ourson Velours Crème Ruban Satin",
      slug: "peluche-ourson-velours-creme",
      sku: "ALM-CAD-001",
      shortDescription: "Douceur irrésistible certifiée dès la naissance, broderie délicate.",
      description:
        "Un compagnon tendre de 32 cm en peluche ultra-douce hypoallergénique, idéal pour une naissance ou la Saint-Valentin.",
      price: 44,
      stock: 0,
      isFeatured: true,
      salesCount: 61,
      motif: "gift",
      variants: [
        { sku: "ALM-CAD-001-CRM-32", label: "Crème — 32 cm", color: "Crème", colorHex: "#F7EFE1", size: "32 cm", stock: 22 },
        { sku: "ALM-CAD-001-CAR-45", label: "Caramel doux — 45 cm", color: "Beige", colorHex: "#C9A173", size: "45 cm", priceOverride: 59, stock: 12 },
      ],
      attributes: [
        { type: "COLOR", value: "Crème" },
        { type: "COLOR", value: "Beige" },
        { type: "MATERIAL", value: "Coton" },
        { type: "AGE", value: "0-3 ans" },
        { type: "OCCASION", value: "Naissance" },
        { type: "OCCASION", value: "Saint-Valentin" },
      ],
    },
    {
      key: "carnet-cuir-vege-or",
      subCategorySlug: "notebooks-et-carnets",
      name: "Carnet Couverture Grainée & Tranche Dorée A5",
      slug: "carnet-couverture-grainee-tranche-doree",
      sku: "ALM-CAD-002",
      shortDescription: "192 pages papier ivoire 120g/m², marque-page ruban et pochette intérieure.",
      description:
        "Un plaisir d'écriture quotidien sans transparence d'encre. Sa couverture souple au grain délicat accompagne réunions, voyages et projets personnels.",
      price: 29,
      stock: 0,
      salesCount: 57,
      motif: "gift",
      variants: [
        { sku: "ALM-CAD-002-IVO", label: "Ivoire doré — A5", color: "Crème", colorHex: "#FAF5EC", size: "A5", stock: 25 },
        { sku: "ALM-CAD-002-BRO", label: "Bronze cacao — A5", color: "Marron", colorHex: "#7A5230", size: "A5", stock: 18 },
        { sku: "ALM-CAD-002-ROS", label: "Rose poudré — A5", color: "Rose poudré", colorHex: "#E8C5C5", size: "A5", stock: 14 },
      ],
      attributes: [
        { type: "COLOR", value: "Crème" },
        { type: "COLOR", value: "Doré" },
        { type: "MATERIAL", value: "Papier premium" },
        { type: "OCCASION", value: "Saint-Valentin" },
      ],
    },
    {
      key: "duo-personnalise-prenom",
      subCategorySlug: "cadeaux-personnalises",
      name: "Duo Personnalisé Prénom : Mug & Carnet Doré",
      slug: "duo-personnalise-prenom-mug-carnet",
      sku: "ALM-CAD-003",
      shortDescription: "Marquage fin au prénom ou initiales dorées (à préciser en note de commande).",
      description:
        "Offrez une attention vraiment unique : nous personnalisons le mug céramique et le carnet A5 avec le prénom de votre choix avant mise en coffret.",
      price: 59,
      compareAtPrice: 68,
      stock: 25,
      isFeatured: true,
      salesCount: 74,
      motif: "gift",
      secondaryLabel: "Prénom doré sur mesure",
      attributes: [
        { type: "COLOR", value: "Blanc" },
        { type: "COLOR", value: "Doré" },
        { type: "MATERIAL", value: "Céramique" },
        { type: "MATERIAL", value: "Papier premium" },
        { type: "OCCASION", value: "Saint-Valentin" },
        { type: "OCCASION", value: "Mariage" },
        { type: "TAG", value: "Personnalisable" },
      ],
    },

    // --- 4. Enfants ---
    {
      key: "guirlande-deco-chambre",
      subCategorySlug: "decoration-enfants",
      name: "Guirlande Fanions & Mobile Nuage en Coton",
      slug: "guirlande-fanions-mobile-nuage-coton",
      sku: "ALM-ENF-001",
      shortDescription: "Décoration murale douce tons ivoire, miel et sable pour chambre d'enfant.",
      description:
        "Apporte une note poétique et apaisante au-dessus d'un lit ou d'un coin lecture. Coton doux cousu main, longueur 2,20 m.",
      price: 38,
      stock: 16,
      salesCount: 33,
      motif: "kids",
      attributes: [
        { type: "COLOR", value: "Crème" },
        { type: "COLOR", value: "Doré" },
        { type: "MATERIAL", value: "Coton" },
        { type: "AGE", value: "0-3 ans" },
        { type: "AGE", value: "3-6 ans" },
        { type: "OCCASION", value: "Naissance" },
      ],
    },
    {
      key: "panier-rangement-chambre",
      subCategorySlug: "decoration-enfants",
      name: "Panier de Rangement Jouets en Corde de Coton",
      slug: "panier-rangement-jouets-corde-coton",
      sku: "ALM-ENF-002",
      shortDescription: "Panier souple grande capacité avec poignées intégrées pour jouets et plaids.",
      description:
        "Garde la chambre ordonnée sans effort. Sa corde de coton tressée tient parfaitement debout tout en restant douce pour les petites mains.",
      price: 45,
      stock: 0, // Out-of-stock state demo
      salesCount: 38,
      motif: "kids",
      attributes: [
        { type: "COLOR", value: "Crème" },
        { type: "COLOR", value: "Beige" },
        { type: "MATERIAL", value: "Coton" },
        { type: "AGE", value: "0-3 ans" },
        { type: "AGE", value: "3-6 ans" },
      ],
    },
    {
      key: "veilleuse-lune-silicone",
      subCategorySlug: "veilleuses-et-lampes",
      name: "Veilleuse Lune Douce Rechargeable Tactile",
      slug: "veilleuse-lune-douce-rechargeable",
      sku: "ALM-ENF-003",
      shortDescription: "Silicone souple sans BPA, lumière chaude réglable 3 intensités et minuterie.",
      description:
        "Rassure les petits au moment du coucher grâce à son halo doré apaisant. Autonomie jusqu'à 18 heures sur une charge USB-C.",
      price: 52,
      compareAtPrice: 60,
      stock: 20,
      isFeatured: true,
      salesCount: 66,
      motif: "kids",
      secondaryLabel: "USB-C • 3 intensités chaudes",
      attributes: [
        { type: "COLOR", value: "Blanc" },
        { type: "COLOR", value: "Doré" },
        { type: "MATERIAL", value: "Silicone alimentaire" },
        { type: "AGE", value: "0-3 ans" },
        { type: "AGE", value: "3-6 ans" },
        { type: "OCCASION", value: "Naissance" },
      ],
    },
    {
      key: "jeu-cubes-bois-montessori",
      subCategorySlug: "jouets-jeux-educatifs",
      name: "Coffret Cubes & Formes Éducatifs en Bois Naturel",
      slug: "coffret-cubes-formes-educatifs-bois",
      sku: "ALM-ENF-004",
      shortDescription: "24 pièces d'éveil en bois lisse peint à l'eau pour motricité et imagination.",
      description:
        "Inspiré de la pédagogie Montessori, ce jeu encourage la coordination, la reconnaissance des formes et les premières constructions en toute sécurité.",
      price: 56,
      stock: 14,
      salesCount: 45,
      motif: "kids",
      attributes: [
        { type: "COLOR", value: "Bois naturel" },
        { type: "COLOR", value: "Beige" },
        { type: "MATERIAL", value: "Bois" },
        { type: "AGE", value: "3-6 ans" },
        { type: "OCCASION", value: "Naissance" },
      ],
    },
  ];

  const createdByKey = new Map<string, { id: string; price: number; name: string; sku: string; imageUrl: string }>();

  for (const prod of standardProducts) {
    const categoryId = categoryMap.get(prod.subCategorySlug);
    if (!categoryId) {
      throw new Error(`Sub-category not found for slug: ${prod.subCategorySlug}`);
    }

    const img1 = await generateWebpAsset(uploadsDir, {
      filename: `prod-${prod.slug}-1.webp`,
      width: 800,
      height: 1000,
      bgStart: "#FFFBF4",
      bgEnd: "#F1E3CB",
      accent: "#D99A35",
      title: prod.name,
      subtitle: prod.sku,
      motif: prod.motif,
    });

    const imagesCreate = [{ url: img1, altText: prod.name, sortOrder: 0 }];

    if (prod.secondaryLabel) {
      const img2 = await generateWebpAsset(uploadsDir, {
        filename: `prod-${prod.slug}-2.webp`,
        width: 800,
        height: 1000,
        bgStart: "#FAF3E7",
        bgEnd: "#EBD5B1",
        accent: "#8A5A24",
        title: prod.name,
        subtitle: prod.secondaryLabel,
        motif: prod.motif,
      });
      imagesCreate.push({ url: img2, altText: `${prod.name} — ${prod.secondaryLabel}`, sortOrder: 1 });
    }

    const totalVariantStock = (prod.variants ?? []).reduce((s, v) => s + v.stock, 0);
    const created = await prisma.product.create({
      data: {
        name: prod.name,
        slug: prod.slug,
        sku: prod.sku,
        shortDescription: prod.shortDescription,
        description: prod.description,
        price: prod.price,
        compareAtPrice: prod.compareAtPrice ?? null,
        stock: prod.variants && prod.variants.length > 0 ? totalVariantStock : prod.stock,
        lowStockThreshold: prod.lowStockThreshold ?? 5,
        isActive: true,
        isFeatured: prod.isFeatured ?? false,
        isPack: false,
        packStockMode: "DERIVED",
        salesCount: prod.salesCount,
        categoryId,
        images: { create: imagesCreate },
        variants: prod.variants
          ? {
              create: prod.variants.map((v, idx) => ({
                sku: v.sku,
                label: v.label,
                color: v.color ?? null,
                colorHex: v.colorHex ?? null,
                size: v.size ?? null,
                priceOverride: v.priceOverride ?? null,
                stock: v.stock,
                sortOrder: idx,
              })),
            }
          : undefined,
        attributes: {
          create: prod.attributes.map((a) => ({
            type: a.type,
            value: a.value,
            slug: slugifyAttr(a.value),
          })),
        },
      },
    });

    createdByKey.set(prod.key, {
      id: created.id,
      price: prod.price,
      name: created.name,
      sku: created.sku,
      imageUrl: img1,
    });
  }

  // 7. 4 Thematic Packs (1 per Pack sub-category) composed of real products
  const packsData: PackSeed[] = [
    {
      subCategorySlug: "pack-mouled",
      name: "Pack Mouled Tradition & Lumière",
      slug: "pack-mouled-tradition-lumiere",
      sku: "ALM-PCK-001",
      shortDescription: "Plateau miroir doré, duo bougie & photophore doré et carafe avec 4 verres striés.",
      description:
        "Pensé pour recevoir autour de l'assida zgougou dans une atmosphère chaleureuse et raffinée. Stock dédié préparé en édition saisonnière.",
      price: 165,
      packStockMode: "DEDICATED",
      dedicatedStock: 12,
      isFeatured: true,
      salesCount: 42,
      components: [
        { productKey: "plateau-miroir-dore", quantity: 1 },
        { productKey: "bougie-photophore-or", quantity: 1 },
        { productKey: "carafe-verres-stries", quantity: 1 },
      ],
      attributes: [
        { type: "COLOR", value: "Doré" },
        { type: "COLOR", value: "Crème" },
        { type: "OCCASION", value: "Mouled" },
        { type: "TAG", value: "Pack thématique" },
      ],
    },
    {
      subCategorySlug: "pack-mariage",
      name: "Pack Mariage Écrin des Mariés",
      slug: "pack-mariage-ecrin-maries",
      sku: "ALM-PCK-002",
      shortDescription: "Carafe & 4 verres ambrés, vase arche céramique, cadre photo laiton doré et plateau miroir.",
      description:
        "Un cadeau de mariage élégant et utile qui accompagne les jeunes mariés dans leur nouveau foyer. Le stock est calculé automatiquement depuis nos pièces en boutique.",
      price: 199,
      packStockMode: "DERIVED",
      isFeatured: true,
      salesCount: 38,
      components: [
        { productKey: "carafe-verres-stries", quantity: 1 },
        { productKey: "vase-ceramique-arche", quantity: 1 },
        { productKey: "cadre-photo-laiton", quantity: 1 },
        { productKey: "plateau-miroir-dore", quantity: 1 },
      ],
      attributes: [
        { type: "COLOR", value: "Doré" },
        { type: "COLOR", value: "Blanc" },
        { type: "OCCASION", value: "Mariage" },
        { type: "TAG", value: "Pack thématique" },
      ],
    },
    {
      subCategorySlug: "pack-saint-valentin",
      name: "Pack Saint-Valentin Douce Attention",
      slug: "pack-saint-valentin-douce-attention",
      sku: "ALM-PCK-003",
      shortDescription: "Peluche ourson velours, bougie photophore doré, cadre laiton et duo personnalisé prénom.",
      description:
        "Réunit tendresse, lumière et touche personnelle dans un coffret prêt à offrir.",
      price: 159,
      packStockMode: "DERIVED",
      salesCount: 47,
      components: [
        { productKey: "peluche-ourson-velours", quantity: 1 },
        { productKey: "bougie-photophore-or", quantity: 1 },
        { productKey: "cadre-photo-laiton", quantity: 1 },
        { productKey: "duo-personnalise-prenom", quantity: 1 },
      ],
      attributes: [
        { type: "COLOR", value: "Crème" },
        { type: "COLOR", value: "Doré" },
        { type: "OCCASION", value: "Saint-Valentin" },
        { type: "TAG", value: "Pack thématique" },
      ],
    },
    {
      subCategorySlug: "pack-naissance",
      name: "Pack Naissance Premier Cocon",
      slug: "pack-naissance-premier-cocon",
      sku: "ALM-PCK-004",
      shortDescription: "Veilleuse lune tactile, peluche ourson velours, guirlande coton et coffret cubes en bois.",
      description:
        "Un coffret tendre et complet pour accueillir bébé et illuminer sa chambre dès les premiers jours.",
      price: 162,
      packStockMode: "DERIVED",
      isFeatured: true,
      salesCount: 51,
      components: [
        { productKey: "veilleuse-lune-silicone", quantity: 1 },
        { productKey: "peluche-ourson-velours", quantity: 1 },
        { productKey: "guirlande-deco-chambre", quantity: 1 },
        { productKey: "jeu-cubes-bois-montessori", quantity: 1 },
      ],
      attributes: [
        { type: "COLOR", value: "Crème" },
        { type: "COLOR", value: "Blanc" },
        { type: "AGE", value: "0-3 ans" },
        { type: "OCCASION", value: "Naissance" },
        { type: "TAG", value: "Pack thématique" },
      ],
    },
  ];

  const createdPacks = [];
  for (const pack of packsData) {
    const categoryId = categoryMap.get(pack.subCategorySlug);
    if (!categoryId) {
      throw new Error(`Pack sub-category not found: ${pack.subCategorySlug}`);
    }

    const componentsTotal = pack.components.reduce((sum, comp) => {
      const target = createdByKey.get(comp.productKey);
      if (!target) throw new Error(`Pack component missing: ${comp.productKey}`);
      return sum + target.price * comp.quantity;
    }, 0);

    const img1 = await generateWebpAsset(uploadsDir, {
      filename: `pack-${pack.slug}-1.webp`,
      width: 800,
      height: 1000,
      bgStart: "#FFFBF4",
      bgEnd: "#ECD8B7",
      accent: "#D99A35",
      title: pack.name,
      subtitle: `${pack.components.length} ARTICLES • PACK EXCLUSIF`,
      motif: "pack",
    });

    const img2 = await generateWebpAsset(uploadsDir, {
      filename: `pack-${pack.slug}-2.webp`,
      width: 800,
      height: 1000,
      bgStart: "#FAF2E3",
      bgEnd: "#E6CCA2",
      accent: "#8A5A24",
      title: pack.name,
      subtitle: "PRÊT À OFFRIR EN ÉCRIN",
      motif: "pack",
    });

    const createdPack = await prisma.product.create({
      data: {
        name: pack.name,
        slug: pack.slug,
        sku: pack.sku,
        shortDescription: pack.shortDescription,
        description: pack.description,
        price: pack.price,
        compareAtPrice: componentsTotal > pack.price ? componentsTotal : null,
        stock: pack.packStockMode === "DEDICATED" ? (pack.dedicatedStock ?? 10) : 0,
        lowStockThreshold: 3,
        isActive: true,
        isFeatured: pack.isFeatured ?? false,
        isPack: true,
        packStockMode: pack.packStockMode,
        salesCount: pack.salesCount,
        categoryId,
        images: {
          create: [
            { url: img1, altText: pack.name, sortOrder: 0 },
            { url: img2, altText: `${pack.name} — Écrin cadeau`, sortOrder: 1 },
          ],
        },
        packItems: {
          create: pack.components.map((c, idx) => {
            const target = createdByKey.get(c.productKey)!;
            return {
              componentProductId: target.id,
              quantity: c.quantity,
              sortOrder: idx,
            };
          }),
        },
        attributes: {
          create: pack.attributes.map((a) => ({
            type: a.type,
            value: a.value,
            slug: slugifyAttr(a.value),
          })),
        },
      },
    });
    createdPacks.push(createdPack);
  }

  // 8. Promo Code & Active Category Offer
  const inSixMonths = new Date();
  inSixMonths.setMonth(inSixMonths.getMonth() + 6);

  const promoBienvenue = await prisma.promoCode.create({
    data: {
      code: "BIENVENUE10",
      description: "10% offerts dès 80 TND d'achat pour découvrir El Amine Shop",
      discountType: "PERCENTAGE",
      discountValue: 10,
      minOrderAmount: 80,
      maxUses: 300,
      usedCount: 2,
      expiresAt: inSixMonths,
      isActive: true,
    },
  });

  await prisma.categoryOffer.create({
    data: {
      title: "Offre Nomade : -10% sur les Thermos et Gourdes",
      categoryId: categoryMap.get("thermos-et-gourdes")!,
      discountType: "PERCENTAGE",
      discountValue: 10,
      startsAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
      expiresAt: inSixMonths,
      isActive: true,
    },
  });

  // 9. Home Banners
  await prisma.banner.createMany({
    data: [
      {
        title: "L'art d'embellir la maison et le quotidien",
        subtitle: "Décoration lumineuse, cuisine nomade et objets durables livrés partout en Tunisie.",
        ctaLabel: "Explorer la boutique",
        ctaUrl: "/produits",
        imageUrl: banner1Url,
        sortOrder: 1,
        isActive: true,
      },
      {
        title: "Des Packs thématiques prêts à offrir",
        subtitle: "Mouled, Mariage, Saint-Valentin ou Naissance : nos coffrets composés à prix doux.",
        ctaLabel: "Découvrir les packs",
        ctaUrl: "/gammes/packs",
        imageUrl: banner2Url,
        sortOrder: 2,
        isActive: true,
      },
      {
        title: "Un univers tendre pour les enfants et les cadeaux",
        subtitle: "Veilleuses douces, jouets en bois, peluches et créations personnalisées au prénom.",
        ctaLabel: "Voir l'univers Enfants",
        ctaUrl: "/gammes/enfants",
        imageUrl: banner3Url,
        sortOrder: 3,
        isActive: true,
      },
    ],
  });

  // 10. Reviews
  await prisma.review.createMany({
    data: [
      {
        authorName: "Yasmine B.",
        authorLocation: "Tunis",
        rating: 5,
        comment:
          "Le Thermos isotherme champagne garde vraiment le café chaud toute la journée. Finition impeccable et livraison en 24h.",
        productId: createdByKey.get("thermos-inox-nomade")!.id,
        isVisible: true,
      },
      {
        authorName: "Mehdi K.",
        authorLocation: "Sousse",
        rating: 5,
        comment:
          "Nous avons offert le Pack Mariage Écrin des Mariés : l'emballage doré et la qualité des pièces ont fait sensation.",
        productId: createdPacks[1].id,
        isVisible: true,
      },
      {
        authorName: "Ines M.",
        authorLocation: "Sfax",
        rating: 5,
        comment:
          "La veilleuse lune et la peluche ourson du Pack Naissance sont adorables. Tout est arrivé parfaitement protégé.",
        productId: createdPacks[3].id,
        isVisible: true,
      },
      {
        authorName: "Sonia T.",
        authorLocation: "La Marsa",
        rating: 5,
        comment:
          "Le duo mug et carnet personnalisé au prénom est sublime. Un cadeau chic et très apprécié.",
        productId: createdByKey.get("duo-personnalise-prenom")!.id,
        isVisible: true,
      },
    ],
  });

  // 11. Physical Stores
  await prisma.store.createMany({
    data: [
      {
        name: "Boutique El Amine — Les Berges du Lac 2",
        address: "Rue du Lac Malaren, Résidence Les Jasmins, Les Berges du Lac 2",
        city: "Tunis",
        phone: "+216 71 862 410",
        openingHours: "Lun–Sam : 09h30 – 20h00",
        latitude: 36.8432,
        longitude: 10.2681,
        rawLocationInput: "36.8432, 10.2681",
        sortOrder: 1,
        isActive: true,
      },
      {
        name: "Boutique El Amine — Sousse Kantaoui",
        address: "Avenue du 14 Janvier, Hammam Sousse",
        city: "Sousse",
        phone: "+216 73 240 190",
        openingHours: "Lun–Sam : 10h00 – 20h00",
        latitude: 35.8698,
        longitude: 10.5943,
        rawLocationInput: "35.8698, 10.5943",
        sortOrder: 2,
        isActive: true,
      },
      {
        name: "Boutique El Amine — Sfax Centre",
        address: "Avenue Habib Bourguiba, Immeuble El Medina",
        city: "Sfax",
        phone: "+216 74 298 520",
        openingHours: "Lun–Sam : 09h00 – 19h30",
        latitude: 34.7398,
        longitude: 10.7603,
        rawLocationInput: "34.7398, 10.7603",
        sortOrder: 3,
        isActive: true,
      },
    ],
  });

  // 12. Static Pages
  await prisma.staticPage.createMany({
    data: [
      {
        slug: "cgv",
        title: "Conditions Générales de Vente",
        seoDescription: "Conditions générales de vente de la boutique en ligne El Amine Shop.",
        content: `## 1. Objet
Les présentes Conditions Générales de Vente régissent l'ensemble des commandes passées sur **El Amine Shop**.

## 2. Prix et devise
Tous les prix sont affichés en Dinar Tunisien (TND), toutes taxes comprises. Les frais de livraison sont indiqués avant validation et offerts dès 150 TND d'achat.

## 3. Commande et paiement
Chaque commande reçoit un numéro de suivi unique. Le règlement s'effectue en espèces à la livraison partout en Tunisie.

## 4. Livraison
Expédition sous 24h ouvrées et livraison en 24h à 72h selon votre gouvernorat.

## 5. Contact
Service client joignable par email à contact@elamineshop.tn ou par téléphone au +216 71 862 410.`,
        isPublished: true,
      },
      {
        slug: "mentions-legales",
        title: "Mentions Légales",
        seoDescription: "Informations légales et éditeur du site El Amine Shop.",
        content: `## Éditeur du site
**El Amine Shop**
Rue du Lac Malaren, Les Berges du Lac 2, 1053 Tunis, Tunisie
Email : contact@elamineshop.tn
Téléphone : +216 71 862 410

## Propriété intellectuelle
La marque El Amine Shop, le logotype calligraphique, les textes et visuels sont protégés par le droit de la propriété intellectuelle.

## Données personnelles
Les informations collectées lors de vos commandes servent uniquement au traitement et à la livraison de vos achats.`,
        isPublished: true,
      },
      {
        slug: "retours",
        title: "Politique de Retours & Échanges",
        seoDescription: "Modalités de retour et d'échange chez El Amine Shop.",
        content: `## Délai de retour
Vous disposez de **14 jours** après réception pour demander un échange ou un retour.

## Conditions
Les articles doivent être retournés non utilisés dans leur emballage d'origine complet. Les cadeaux personnalisés au prénom ne peuvent être repris qu'en cas de défaut ou de casse durant le transport.

## Colis endommagé
En cas de casse à la réception, contactez-nous sous 48h avec une photo : nous procédons immédiatement au remplacement.`,
        isPublished: true,
      },
    ],
  });

  // 13. Sample Customers & Orders
  const customer1 = await prisma.customer.create({
    data: {
      fullName: "Amira Ben Salem",
      phone: "+216 22 415 890",
      email: "amira.bensalem@example.tn",
      address: "14 Rue des Oliviers, El Menzah 6",
      city: "Ariana",
      governorate: "Ariana",
    },
  });

  const customer2 = await prisma.customer.create({
    data: {
      fullName: "Karim Trabelsi",
      phone: "+216 55 782 104",
      email: "karim.trabelsi@example.tn",
      address: "Avenue Taieb Mhiri, Résidence Ennour",
      city: "Sousse",
      governorate: "Sousse",
    },
  });

  const thermosProduct = await prisma.product.findUnique({
    where: { slug: "thermos-isotherme-double-paroi-inox" },
    include: { variants: { orderBy: { sortOrder: "asc" }, take: 1 }, images: { take: 1 } },
  });

  await prisma.order.create({
    data: {
      orderNumber: "ALM-2026-0001",
      customerId: customer1.id,
      status: "DELIVERED",
      paymentMethod: "COD",
      subtotal: 126,
      discountAmount: 12.6,
      shippingCost: 7,
      total: 120.4,
      currency: "TND",
      promoCodeId: promoBienvenue.id,
      promoCodeSnapshot: promoBienvenue.code,
      shippingZoneId: zoneTunis.id,
      shippingName: customer1.fullName,
      shippingPhone: customer1.phone,
      shippingEmail: customer1.email,
      shippingAddress: customer1.address,
      shippingCity: customer1.city,
      shippingGovernorate: customer1.governorate,
      items: {
        create: [
          {
            productId: thermosProduct!.id,
            variantId: thermosProduct!.variants[0]?.id ?? null,
            productNameSnapshot: thermosProduct!.name,
            productSkuSnapshot: thermosProduct!.variants[0]?.sku ?? thermosProduct!.sku,
            variantLabelSnapshot: thermosProduct!.variants[0]?.label ?? null,
            productImageSnapshot: thermosProduct!.images[0]?.url ?? null,
            unitPrice: 48,
            quantity: 1,
            lineTotal: 48,
          },
          {
            productId: createdByKey.get("carafe-verres-stries")!.id,
            productNameSnapshot: createdByKey.get("carafe-verres-stries")!.name,
            productSkuSnapshot: createdByKey.get("carafe-verres-stries")!.sku,
            productImageSnapshot: createdByKey.get("carafe-verres-stries")!.imageUrl,
            unitPrice: 78,
            quantity: 1,
            lineTotal: 78,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: "ALM-2026-0002",
      customerId: customer2.id,
      status: "PENDING",
      paymentMethod: "COD",
      subtotal: 199,
      discountAmount: 0,
      shippingCost: 0,
      total: 199,
      currency: "TND",
      shippingZoneId: zoneSahel.id,
      shippingName: customer2.fullName,
      shippingPhone: customer2.phone,
      shippingEmail: customer2.email,
      shippingAddress: customer2.address,
      shippingCity: customer2.city,
      shippingGovernorate: customer2.governorate,
      notes: "Carte cadeau : Tous nos vœux de bonheur !",
      items: {
        create: [
          {
            productId: createdPacks[1].id,
            productNameSnapshot: createdPacks[1].name,
            productSkuSnapshot: createdPacks[1].sku,
            productImageSnapshot: `/uploads/seed/pack-${createdPacks[1].slug}-1.webp`,
            unitPrice: 199,
            quantity: 1,
            lineTotal: 199,
          },
        ],
      },
    },
  });

  console.log(
    `[seed] Seeded El Amine Shop: 5 gammes, 18 sub-categories, ${standardProducts.length} standard products, and ${packsData.length} thematic packs.`
  );
}

main()
  .catch((err) => {
    console.error("[seed] Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
