import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { CategorySummaryDTO, PublicSiteSettingsDTO } from "@alamine/shared";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="5" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.85 21v-7.7h2.58l.39-3h-2.97V8.38c0-.87.24-1.46 1.49-1.46h1.59V4.23c-.28-.04-1.22-.12-2.32-.12-2.3 0-3.87 1.4-3.87 3.98v2.22H8.15v3h2.59V21h3.11Z" />
    </svg>
  );
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.15v13.67a2.89 2.89 0 1 1-2.01-2.75V9.71a6.04 6.04 0 1 0 5.16 5.98V8.81a7.95 7.95 0 0 0 4.65 1.49V7.16c-.3 0-.59-.16-.88-.47Z" />
    </svg>
  );
}

interface FooterProps {
  settings: PublicSiteSettingsDTO;
  categories: CategorySummaryDTO[];
}

export function Footer({ settings, categories }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink text-[#eadbca]">
      <div className="boutique-container grid gap-10 py-14 sm:py-16 md:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1.3fr] lg:gap-14">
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

          <div className="mt-6 flex items-center gap-3.5">
            {settings.socialLinks.instagram ? (
              <a
                href={settings.socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Instagram ${settings.shopName}`}
                title="Instagram"
                className="group inline-flex h-12 w-12 items-center justify-center rounded-full border border-gold/45 bg-surface/5 text-cream transition-[transform,border-color,background-color,color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-gold hover:bg-gold/15 hover:text-gold hover:shadow-[0_0_18px_rgba(247,174,65,0.22)] focus-visible:outline-gold"
              >
                <InstagramIcon className="h-5 w-5" />
              </a>
            ) : null}
            {settings.socialLinks.facebook ? (
              <a
                href={settings.socialLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Facebook ${settings.shopName}`}
                title="Facebook"
                className="group inline-flex h-12 w-12 items-center justify-center rounded-full border border-gold/45 bg-surface/5 text-cream transition-[transform,border-color,background-color,color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-gold hover:bg-gold/15 hover:text-gold hover:shadow-[0_0_18px_rgba(247,174,65,0.22)] focus-visible:outline-gold"
              >
                <FacebookIcon className="h-5 w-5" />
              </a>
            ) : null}
            {settings.socialLinks.tiktok ? (
              <a
                href={settings.socialLinks.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`TikTok ${settings.shopName}`}
                title="TikTok"
                className="group inline-flex h-12 w-12 items-center justify-center rounded-full border border-gold/45 bg-surface/5 text-cream transition-[transform,border-color,background-color,color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-gold hover:bg-gold/15 hover:text-gold hover:shadow-[0_0_18px_rgba(247,174,65,0.22)] focus-visible:outline-gold"
              >
                <TikTokIcon className="h-5 w-5" />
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
        <div className="boutique-container flex items-center justify-center py-5 text-xs text-[#dfd0be] sm:justify-start">
          <p>© {year} {settings.shopName}. Tous droits réservés.</p>
        </div>
      </div>
    </footer>
  );
}
