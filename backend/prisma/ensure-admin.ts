import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_NAME?.trim() || "Direction El Amine";

  if (!email || !password) {
    console.log("[ensure-admin] ADMIN_EMAIL or ADMIN_PASSWORD not set, skipping.");
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`[ensure-admin] Admin user already exists (${email}).`);
  } else {
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName,
        role: "ADMIN",
      },
    });
    console.log(`[ensure-admin] Created initial admin account (${email}).`);
  }

  const existingSettings = await prisma.siteSetting.findUnique({
    where: { id: "default" },
  });
  if (!existingSettings) {
    await prisma.siteSetting.create({
      data: {
        id: "default",
        shopName: "El Amine Shop",
        tagline:
          "Art de vivre, décoration intérieure, cadeaux raffinés, univers enfants et packs thématiques en Tunisie",
        email: "contact@elamineshop.tn",
        phone: "+216 71 862 410",
        whatsapp: "+216 22 862 410",
        address: "Rue du Lac Malaren, Les Berges du Lac 2, 1053 Tunis",
        socialLinks: {
          instagram: "https://instagram.com/elamineshop.tn",
          facebook: "https://facebook.com/elamineshop.tn",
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
          heroTitle: "L'art d'offrir et d'embellir chaque instant du quotidien",
          heroSubtitle:
            "Chez El Amine Shop, nous réunissons des objets durables pour la cuisine nomade, la maison, les cadeaux personnalisés et la chambre des enfants.",
          storyTitle: "Notre maison",
          storyParagraphs: [
            "El Amine Shop sélectionne avec soin des pièces élégantes, fonctionnelles et chaleureuses qui transforment les petits gestes de tous les jours.",
            "Du thermos isotherme au tapis de salon, en passant par nos packs dédiés au Mouled, au Mariage, à la Saint-Valentin ou à la Naissance, chaque sélection privilégie la qualité des matières et le soin du détail.",
          ],
          craftsmanshipQuote:
            "Un bel objet ou un cadeau bien pensé crée un souvenir qui reste.",
          imageUrl: "/uploads/seed/about-atelier.webp",
          pillars: [
            {
              title: "Sélection exigeante",
              description:
                "Céramique, inox 304, coton doux, bois naturel et verre borosilicate choisis pour durer.",
            },
            {
              title: "Packs prêts à offrir",
              description:
                "Coffrets thématiques pensés pour chaque fête et étape de vie, préparés dans un emballage soigné.",
            },
            {
              title: "Livraison partout en Tunisie",
              description:
                "Expédition rapide en 24 à 72h avec paiement à la livraison et service client réactif.",
            },
          ],
        },
        promoBannerConfig: {
          title: "Nos Packs thématiques prêts à offrir",
          subtitle:
            "Mouled, Mariage, Saint-Valentin ou Naissance : profitez de nos coffrets composés à tarif privilégié.",
          ctaLabel: "Découvrir les packs",
          ctaUrl: "/gammes/packs",
          imageUrl: "/uploads/seed/promo-banner.webp",
          enabled: true,
        },
      },
    });
    console.log("[ensure-admin] Created default SiteSetting row.");
  }
}

ensureAdmin()
  .catch((err) => {
    console.error("[ensure-admin] Failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
