import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { CartProvider } from "@/context/CartContext";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const viewport: Viewport = {
  themeColor: "#FFFBF4",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "El Amine Shop — Décoration, Cuisine Nomade, Cadeaux, Enfants & Packs",
    template: "%s | El Amine Shop",
  },
  description:
    "Boutique tunisienne d'art de vivre : cuisine nomade, décoration maison, cadeaux personnalisés, univers enfants et packs thématiques. Livraison partout en Tunisie.",
  openGraph: {
    type: "website",
    locale: "fr_TN",
    siteName: "El Amine Shop",
    title: "El Amine Shop — Art de vivre, Décoration & Cadeaux en Tunisie",
    description:
      "Cuisine nomade, décoration maison, cadeaux, univers enfants et packs thématiques. Livraison partout en Tunisie.",
  },
  icons: {
    icon: "/images/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" dir="ltr" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-screen bg-surface text-ink antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
