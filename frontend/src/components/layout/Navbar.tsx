"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, MapPin, Menu, Search, ShoppingBag } from "lucide-react";
import type { CategorySummaryDTO, PublicSiteSettingsDTO } from "@alamine/shared";
import { useCart } from "@/context/CartContext";
import { SearchBar } from "./SearchBar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface NavbarProps {
  settings: PublicSiteSettingsDTO;
  categories: CategorySummaryDTO[];
}

export function Navbar({ settings, categories }: NavbarProps) {
  const pathname = usePathname();
  const { itemCount, openCart, isHydrated } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [gammesDropdownOpen, setGammesDropdownOpen] = useState(false);

  const navLinks = [
    { href: "/produits", label: "Produits" },
    { href: "/produits?promo=true", label: "Promotions" },
    { href: "/boutiques", label: "Nos boutiques" },
    { href: "/a-propos", label: "À propos" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile menu + Brand Logo */}
        <div className="flex items-center gap-2 lg:gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Ouvrir le menu de navigation"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>

          <Link
            href="/"
            className="flex items-center focus-visible:rounded-md"
            aria-label="El Amine Shop — Accueil"
          >
            <Image
              src="/images/logo.png"
              alt="El Amine Shop"
              width={76}
              height={70}
              priority
              className="h-12 w-auto object-contain sm:h-14"
            />
          </Link>
        </div>

        {/* Center: Desktop Navigation */}
        <nav aria-label="Navigation principale" className="hidden lg:flex items-center gap-1">
          <div
            className="relative"
            onMouseEnter={() => setGammesDropdownOpen(true)}
            onMouseLeave={() => setGammesDropdownOpen(false)}
          >
            <Link
              href="/gammes"
              onFocus={() => setGammesDropdownOpen(true)}
              className={cn(
                "inline-flex h-10 items-center gap-1 rounded-lg px-3.5 text-sm font-medium transition-colors hover:bg-cream hover:text-bronze",
                pathname.startsWith("/gammes") ? "text-bronze" : "text-ink"
              )}
            >
              <span>Gammes</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform duration-200",
                  gammesDropdownOpen && "rotate-180"
                )}
                aria-hidden="true"
              />
            </Link>

            {gammesDropdownOpen && categories.length > 0 ? (
              <div className="absolute top-full start-0 pt-2 w-[720px] max-w-[90vw]">
                <div className="grid grid-cols-3 gap-x-6 gap-y-5 rounded-2xl border border-hairline bg-surface p-6 shadow-xl">
                  {categories.map((gamme) => (
                    <div key={gamme.id} className="space-y-2">
                      <Link
                        href={`/gammes/${gamme.slug}`}
                        onClick={() => setGammesDropdownOpen(false)}
                        className="block font-serif text-lg font-semibold text-ink hover:text-bronze transition-colors"
                      >
                        {gamme.name}
                      </Link>
                      {gamme.children && gamme.children.length > 0 ? (
                        <ul className="space-y-1.5">
                          {gamme.children.map((sub) => (
                            <li key={sub.id}>
                              <Link
                                href={`/categories/${sub.slug}`}
                                onClick={() => setGammesDropdownOpen(false)}
                                className="block text-sm leading-snug text-ink-muted hover:text-bronze transition-colors"
                              >
                                {sub.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                  <div className="col-span-3 border-t border-hairline pt-3 text-end">
                    <Link
                      href="/gammes"
                      onClick={() => setGammesDropdownOpen(false)}
                      className="text-xs font-semibold text-bronze hover:underline"
                    >
                      Voir toutes les gammes
                    </Link>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {navLinks.map((link) => {
            const isActive =
              link.href === "/produits"
                ? pathname === "/produits"
                : pathname.startsWith(link.href.split("?")[0]) &&
                  link.href !== "/produits?promo=true";
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "inline-flex h-10 items-center rounded-lg px-3.5 text-sm font-medium transition-colors hover:bg-cream hover:text-bronze",
                  isActive ? "text-bronze" : "text-ink"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Desktop Search + Mobile Search Toggle + Cart */}
        <div className="flex items-center gap-2">
          <div className="hidden xl:block w-72">
            <SearchBar currency={settings.currency} locale={settings.locale} />
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="xl:hidden"
            aria-label="Afficher la barre de recherche"
            aria-expanded={mobileSearchOpen}
            onClick={() => setMobileSearchOpen((prev) => !prev)}
          >
            <Search className="h-5 w-5" />
          </Button>

          <Button
            variant="outline"
            onClick={openCart}
            aria-label={`Ouvrir le panier (${itemCount} articles)`}
            className="relative h-11 rounded-full border-hairline bg-cream/60 px-3.5 sm:px-4 hover:border-gold-deep hover:bg-cream"
          >
            <ShoppingBag className="h-4.5 w-4.5 text-bronze" aria-hidden="true" />
            <span className="hidden sm:inline text-sm font-medium text-ink">Panier</span>
            <span
              aria-live="polite"
              className="inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-gold px-1.5 text-[11px] font-bold tabular-nums text-ink"
            >
              {isHydrated ? itemCount : 0}
            </span>
          </Button>
        </div>
      </div>

      {/* Collapsible search bar for tablet/mobile */}
      {mobileSearchOpen ? (
        <div className="border-t border-hairline bg-surface px-4 py-3 xl:hidden">
          <div className="mx-auto max-w-2xl">
            <SearchBar
              currency={settings.currency}
              locale={settings.locale}
              onNavigate={() => setMobileSearchOpen(false)}
            />
          </div>
        </div>
      ) : null}

      {/* Mobile Navigation Drawer */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="start" className="p-0">
          <SheetHeader>
            <SheetTitle>{settings.shopName}</SheetTitle>
            <SheetDescription>Navigation de la boutique</SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            <SearchBar
              currency={settings.currency}
              locale={settings.locale}
              onNavigate={() => setMobileMenuOpen(false)}
            />

            <div className="space-y-1">
              <p className="mb-2 text-xs font-semibold text-bronze">Nos gammes</p>
              {categories.map((gamme) => (
                <div key={gamme.id} className="py-1.5">
                  <Link
                    href={`/gammes/${gamme.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block font-serif text-lg font-semibold text-ink hover:text-bronze"
                  >
                    {gamme.name}
                  </Link>
                  {gamme.children && gamme.children.length > 0 ? (
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 ps-3 border-s border-hairline">
                      {gamme.children.map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/categories/${sub.slug}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="text-sm text-ink-muted hover:text-bronze"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="border-t border-hairline pt-4 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-11 items-center rounded-lg px-2 text-base font-medium text-ink hover:bg-cream hover:text-bronze"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="border-t border-hairline pt-4 text-xs text-ink-muted space-y-1.5">
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-bronze shrink-0" aria-hidden="true" />
                <span>{settings.address}</span>
              </p>
              <p>{settings.phone}</p>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
