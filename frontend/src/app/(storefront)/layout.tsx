import type { CategorySummaryDTO, PublicSiteSettingsDTO } from "@alamine/shared";
import { getCategoriesTree, getPublicSettings } from "@/lib/services/storefront.service";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/shop/CartDrawer";

const FALLBACK_SETTINGS: PublicSiteSettingsDTO = {
  shopName: "El Amine Shop",
  tagline: "Art de vivre, décoration, cadeaux raffinés, univers enfants et packs thématiques en Tunisie",
  email: "contact@elamineshop.tn",
  phone: "+216 71 862 410",
  whatsapp: null,
  address: "Les Berges du Lac 2, 1053 Tunis",
  socialLinks: {},
  currency: "TND",
  locale: "fr-TN",
  freeShippingThreshold: 150,
  defaultShippingFee: 7,
  announcementBarEnabled: true,
  announcementBarText: "Livraison offerte dès 150 TND d'achat | Paiement à la livraison partout en Tunisie",
  paymentMethods: [],
  aboutConfig: {
    heroTitle: "",
    heroSubtitle: "",
    storyTitle: "",
    storyParagraphs: [],
    craftsmanshipQuote: "",
    imageUrl: "",
    pillars: [],
  },
  promoBannerConfig: {
    title: "",
    subtitle: "",
    ctaLabel: "",
    ctaUrl: "/produits?promo=true",
    imageUrl: "",
    enabled: false,
  },
  deliveryZones: [],
};

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let settings = FALLBACK_SETTINGS;
  let categories: CategorySummaryDTO[] = [];

  try {
    const [fetchedSettings, fetchedCategories] = await Promise.all([
      getPublicSettings(),
      getCategoriesTree(),
    ]);
    settings = fetchedSettings;
    categories = fetchedCategories;
  } catch {
    // Graceful fallback if API is momentarily unavailable during startup
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:bg-ink focus:px-4 focus:py-2.5 focus:text-xs focus:font-semibold focus:text-surface focus:shadow-lg"
      >
        Aller au contenu principal
      </a>
      <AnnouncementBar
        enabled={settings.announcementBarEnabled}
        text={settings.announcementBarText}
      />
      <Navbar settings={settings} categories={categories} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer settings={settings} categories={categories} />
      <CartDrawer
        currency={settings.currency}
        locale={settings.locale}
        freeShippingThreshold={settings.freeShippingThreshold}
      />
    </div>
  );
}
