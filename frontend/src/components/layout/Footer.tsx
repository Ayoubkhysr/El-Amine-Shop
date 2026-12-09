import Image from "next/image";
import Link from "next/link";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import type { CategorySummaryDTO, PublicSiteSettingsDTO } from "@alamine/shared";

interface FooterProps {
  settings: PublicSiteSettingsDTO;
  categories: CategorySummaryDTO[];
}

export function Footer({ settings, categories }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink text-[#eadbca]">
      <div className="boutique-container grid gap-10 py-14 sm:py-16 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr] lg:gap-14">
        {/* Brand column — Logo only (no text or tagline next to/under it) */}
        <div className="flex flex-col items-start">
          <Link
            href="/"
            aria-label="El Amine Shop — Accueil"
            className="inline-flex items-center focus-visible:outline-gold"
          >
            <Image
              src="/images/logo.png"
              alt="El Amine Shop"
              width={104}
              height={96}
              className="h-18 w-auto object-contain sm:h-20"
            />
          </Link>

          <div className="mt-6 flex items-center gap-3">
            {settings.socialLinks.instagram ? (
              <a
                href={settings.socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram El Amine Shop"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#8e745c] text-[#f3e5d5] transition-colors hover:border-gold hover:text-gold"
              >
                <Instagram className="h-4.5 w-4.5" aria-hidden="true" />
              </a>
            ) : null}
            {settings.socialLinks.facebook ? (
              <a
                href={settings.socialLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook El Amine Shop"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#8e745c] text-sm font-semibold text-[#f3e5d5] transition-colors hover:border-gold hover:text-gold"
              >
                f
              </a>
            ) : null}
            {settings.socialLinks.tiktok ? (
              <a
                href={settings.socialLinks.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok El Amine Shop"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#8e745c] text-xs font-semibold text-[#f3e5d5] transition-colors hover:border-gold hover:text-gold"
              >
                TT
              </a>
            ) : null}
          </div>
        </div>

        {/* Gammes column */}
        <div>
          <h3 className="font-serif text-[22px] font-medium text-surface">Nos gammes</h3>
          <ul className="mt-5 space-y-3 text-sm text-[#dfd0be]">
            {categories.map((gamme) => (
              <li key={gamme.id}>
                <Link
                  href={`/gammes/${gamme.slug}`}
                  className="hover:text-gold transition-colors"
                >
                  {gamme.name}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/produits?promo=true"
                className="text-gold hover:underline underline-offset-4"
              >
                Promotions
              </Link>
            </li>
          </ul>
        </div>

        {/* Informations column */}
        <div>
          <h3 className="font-serif text-[22px] font-medium text-surface">Informations</h3>
          <ul className="mt-5 space-y-3 text-sm text-[#dfd0be]">
            <li>
              <Link href="/a-propos" className="hover:text-gold transition-colors">
                À propos
              </Link>
            </li>
            <li>
              <Link href="/boutiques" className="hover:text-gold transition-colors">
                Nos boutiques
              </Link>
            </li>
            <li>
              <Link href="/pages/cgv" className="hover:text-gold transition-colors">
                Conditions générales de vente
              </Link>
            </li>
            <li>
              <Link href="/pages/mentions-legales" className="hover:text-gold transition-colors">
                Mentions légales
              </Link>
            </li>
            <li>
              <Link href="/pages/retours" className="hover:text-gold transition-colors">
                Livraison &amp; retours
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact column */}
        <div>
          <h3 className="font-serif text-[22px] font-medium text-surface">Restons en contact</h3>
          <p className="mt-5 text-sm leading-relaxed text-[#dfd0be]">
            Une question sur un article ou un pack ? Notre équipe vous accompagne avec plaisir.
          </p>
          <ul className="mt-5 space-y-3 text-sm text-[#dfd0be]">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>{settings.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <a
                href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                className="hover:text-gold transition-colors"
              >
                {settings.phone}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <a
                href={`mailto:${settings.email}`}
                className="hover:text-gold transition-colors"
              >
                {settings.email}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#5a4636]">
        <div className="boutique-container flex flex-col items-start justify-between gap-3 py-5 text-xs text-[#dfd0be] sm:flex-row sm:items-center">
          <p>© {year} {settings.shopName}. Tous droits réservés.</p>
          <p>Paiement à la livraison partout en Tunisie • Devise : {settings.currency}</p>
        </div>
      </div>
    </footer>
  );
}
