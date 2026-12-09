"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  RotateCcw,
  Star,
  Truck,
  Wallet,
} from "lucide-react";
import type { HomePayloadDTO } from "@alamine/shared";
import { ProductCard } from "./ProductCard";
import { formatPrice } from "@/lib/format";

function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

/** Splits a CMS heading nicely to italicize the middle portion in bronze like the editorial reference */
function renderEditorialHeading(text: string): React.ReactNode {
  const words = text.trim().split(/\s+/);
  if (words.length <= 3) return text;
  const splitA = Math.ceil(words.length / 3);
  const splitB = Math.ceil((words.length * 2) / 3);
  return (
    <>
      {words.slice(0, splitA).join(" ")}
      <br />
      <em>{words.slice(splitA, splitB).join(" ")}</em>
      <br />
      {words.slice(splitB).join(" ")}
    </>
  );
}

const SLIDE_EYEBROWS = [
  "L'ART DE VIVRE AU QUOTIDIEN",
  "DES COFFRETS POUR CHAQUE MOMENT",
  "LE PLAISIR DE FAIRE PLAISIR",
];

interface HomeSectionsProps {
  data: HomePayloadDTO;
}

export function HomeSections({ data }: HomeSectionsProps) {
  const { banners, categories, bestSellers, reviews, settings } = data;
  const reduced = useReducedMotion();

  const slides =
    banners.length > 0
      ? banners.map((b, index) => ({
          id: b.id,
          eyebrow: SLIDE_EYEBROWS[index % SLIDE_EYEBROWS.length],
          title: b.title,
          subtitle: b.subtitle ?? settings.tagline,
          ctaLabel: b.ctaLabel ?? "Découvrir nos gammes",
          ctaUrl: b.ctaUrl ?? "/gammes",
          imageUrl: b.imageUrl?.trim() || "/boutique-hero.webp",
        }))
      : [
          {
            id: "default-1",
            eyebrow: SLIDE_EYEBROWS[0],
            title: "Les petits bonheurs font les grandes histoires.",
            subtitle: settings.tagline,
            ctaLabel: "Découvrir nos gammes",
            ctaUrl: "/gammes",
            imageUrl: "/boutique-hero.webp",
          },
        ];

  const aboutImageUrl =
    settings.aboutConfig.imageUrl?.trim() &&
    settings.aboutConfig.imageUrl !== "/uploads/seed/about-atelier.webp" &&
    settings.aboutConfig.imageUrl !== "/boutique-still-life.png"
      ? settings.aboutConfig.imageUrl
      : "/boutique-still-life.webp";

  const promoImageUrl =
    settings.promoBannerConfig.imageUrl?.trim() &&
    settings.promoBannerConfig.imageUrl !== "/boutique-still-life.png"
      ? settings.promoBannerConfig.imageUrl
      : "/boutique-still-life.webp";

  const [slideIndex, setSlideIndex] = useState(0);
  const [reviewIndex, setReviewIndex] = useState(0);
  const productsScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [reduced, slides.length]);

  const activeSlide = slides[slideIndex % slides.length];

  function scrollBestSellers(direction: -1 | 1) {
    productsScrollRef.current?.scrollBy({
      left: direction * 340,
      behavior: reduced ? "instant" : "smooth",
    });
  }

  return (
    <div>
      {/* 1. Full-Bleed Editorial Hero */}
      <section
        aria-label="À découvrir"
        className="relative min-h-[580px] sm:min-h-[610px] overflow-hidden bg-[#f0e9dc]"
      >
        <div className="absolute inset-0">
          <AnimatePresence mode="sync">
            <motion.div
              key={activeSlide.id}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="absolute inset-0"
            >
              <Image
                src={activeSlide.imageUrl}
                alt={activeSlide.title}
                fill
                priority
                fetchPriority="high"
                sizes="100vw"
                className="object-cover object-center"
              />
            </motion.div>
          </AnimatePresence>
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,251,244,0.97)_0%,rgba(255,251,244,0.92)_38%,rgba(255,251,244,0.58)_62%,rgba(255,251,244,0.08)_100%)] sm:bg-[linear-gradient(90deg,rgba(255,251,244,0.98)_0%,rgba(255,251,244,0.94)_25%,rgba(255,251,244,0.62)_45%,rgba(255,251,244,0)_69%)]"
        />

        <div className="boutique-container relative flex min-h-[580px] sm:min-h-[610px] flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="max-w-[560px] py-12 pb-24 sm:pb-24"
            >
              <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
                <span className="h-px w-8 bg-gold-deep" aria-hidden="true" />
                {activeSlide.eyebrow}
              </span>

              <h1 className="mt-6 font-serif text-[46px] font-medium leading-[0.94] tracking-[-0.035em] text-ink sm:text-[64px] lg:text-[82px]">
                {renderEditorialHeading(activeSlide.title)}
              </h1>

              <p className="mt-6 max-w-[390px] text-sm leading-[1.78] text-ink-body sm:text-[15px]">
                {activeSlide.subtitle}
              </p>

              <Link
                href={activeSlide.ctaUrl}
                className="btn-gold-primary mt-8 inline-flex min-h-[50px] items-center justify-center gap-6 px-6 text-xs font-semibold uppercase tracking-[0.08em]"
              >
                <span>{activeSlide.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </motion.div>
          </AnimatePresence>

          {/* Hero Bottom Controls */}
          <div className="absolute inset-x-0 bottom-6 flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() =>
                  setSlideIndex((prev) => (prev + slides.length - 1) % slides.length)
                }
                aria-label="Diapositive précédente"
                className="inline-flex h-11 w-11 items-center justify-center text-ink transition-colors hover:text-bronze cursor-pointer"
              >
                <ArrowLeft className="h-4.5 w-4.5" />
              </button>

              <span className="text-xs font-semibold tabular-nums tracking-[0.1em] text-ink">
                0{slideIndex + 1}
              </span>

              <div className="flex items-center gap-1" role="tablist" aria-label="Sélectionner une diapositive">
                {slides.map((s, idx) => {
                  const active = idx === slideIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Afficher la diapositive ${idx + 1}`}
                      onClick={() => setSlideIndex(idx)}
                      className="inline-flex h-11 items-center px-1 cursor-pointer"
                    >
                      <span
                        className={`block h-[2px] transition-all duration-300 ${
                          active ? "w-9 bg-bronze" : "w-5 bg-ink/35 hover:bg-bronze/70"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <span className="text-xs font-medium tabular-nums tracking-[0.1em] text-ink-muted">
                0{slides.length}
              </span>

              <button
                type="button"
                onClick={() => setSlideIndex((prev) => (prev + 1) % slides.length)}
                aria-label="Diapositive suivante"
                className="inline-flex h-11 w-11 items-center justify-center text-ink transition-colors hover:text-bronze cursor-pointer"
              >
                <ArrowRight className="h-4.5 w-4.5" />
              </button>
            </div>

            <a
              href="#apropos"
              className="hidden sm:inline-flex min-h-11 items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-ink hover:text-bronze transition-colors"
            >
              <span>Faites défiler</span>
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute end-5 top-1/2 -translate-y-1/2 [writing-mode:vertical-rl] text-xs font-medium uppercase tracking-[0.2em] text-surface drop-shadow-[0_1px_4px_rgba(43,27,14,0.65)]"
        >
          UNE MAISON, MILLE HISTOIRES
        </div>
      </section>

      {/* 3. About / Brand Editorial Split */}
      <section id="apropos" className="boutique-container py-20 lg:py-28">
        <div className="flex flex-col items-stretch gap-12 lg:flex-row lg:items-center lg:gap-24 xl:gap-32">
          <Reveal className="relative w-full lg:w-[46%] shrink-0 pe-5 sm:pe-0">
            <div className="relative h-[320px] sm:h-[430px] w-full overflow-hidden bg-subtle">
              <Image
                src={aboutImageUrl}
                alt="Sélection d'objets et de cadeaux pour la maison El Amine Shop"
                fill
                sizes="(max-width: 1024px) 100vw, 46vw"
                className="object-cover"
              />
            </div>
            <div
              aria-hidden="true"
              className="absolute -end-1 sm:-end-9 bottom-8 flex h-28 w-28 flex-col items-center justify-center gap-1 rounded-full bg-cream text-center text-bronze outline-1 -outline-offset-[7px] outline-[#d6b780] shadow-sm"
            >
              <span className="text-xs font-semibold tracking-[0.06em]">CHOISI</span>
              <Heart className="h-4.5 w-4.5 stroke-[1.6]" />
              <span className="text-xs font-semibold tracking-[0.06em]">AVEC SOIN</span>
            </div>
          </Reveal>

          <Reveal className="max-w-[500px]">
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
              Bienvenue chez {settings.shopName}
            </span>
            <h2 className="mt-4 font-serif text-[40px] font-medium leading-[1.02] tracking-[-0.025em] text-ink sm:text-[52px]">
              {settings.aboutConfig.storyTitle?.trim() ? (
                renderEditorialHeading(settings.aboutConfig.storyTitle)
              ) : (
                <>
                  De belles choses pour
                  <br />
                  <em>une vie plus douce.</em>
                </>
              )}
            </h2>
            <div className="my-6 h-px w-12 bg-gold-deep" aria-hidden="true" />
            <div className="space-y-3.5 text-sm leading-[1.8] text-ink-body sm:text-[15px]">
              {(settings.aboutConfig.storyParagraphs.length > 0
                ? settings.aboutConfig.storyParagraphs.slice(0, 2)
                : [
                    "Chez El Amine Shop, nous sélectionnons des pièces pleines de charme pour embellir le quotidien et célébrer chaque moment qui compte.",
                  ]
              ).map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
            <Link
              href="/a-propos"
              className="mt-7 inline-flex min-h-11 items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-bronze hover:underline underline-offset-4"
            >
              <span>Un peu plus sur nous</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 4. Nos Gammes Grid (Cream Band) */}
      {categories.length > 0 ? (
        <section id="gammes" className="bg-cream py-20 lg:py-28">
          <div className="boutique-container">
            <Reveal className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
                  Trouvez votre bonheur
                </span>
                <h2 className="mt-3.5 font-serif text-[40px] font-medium leading-[1.02] tracking-[-0.025em] text-ink sm:text-[54px]">
                  Nos <em>gammes</em>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-body">
                  Nos univers pensés pour chaque envie et chaque grande occasion.
                </p>
              </div>
            <Link
              href="/produits"
              className="inline-flex min-h-11 items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-bronze hover:underline underline-offset-4 self-start sm:self-end"
            >
              <span>Tout découvrir</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Reveal>

          <div className="grid grid-cols-2 gap-x-3.5 gap-y-7 md:grid-cols-3 lg:grid-cols-5 lg:gap-5">
            {categories.map((gamme) => (
              <Reveal key={gamme.id}>
                <Link
                  href={`/gammes/${gamme.slug}`}
                  className="group block transition-transform duration-300 ease-out hover:-translate-y-1.5"
                >
                  <div className="relative h-[210px] sm:h-[245px] lg:h-[265px] w-full overflow-hidden bg-subtle outline-2 -outline-offset-2 outline-transparent transition-[outline-color] duration-200 group-hover:outline-gold-deep">
                    {gamme.imageUrl ? (
                      <Image
                        src={gamme.imageUrl}
                        alt={gamme.name}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                      />
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-4">
                    <div className="min-w-0">
                      <h3 className="font-serif text-[21px] sm:text-[23px] font-medium leading-tight text-ink group-hover:text-bronze transition-colors">
                        {gamme.name}
                      </h3>
                      <span className="mt-1.5 block text-xs text-ink-muted">
                        {gamme.productCount}{" "}
                        {gamme.productCount > 1 ? "articles" : "article"}
                      </span>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-bronze transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      ) : null}

      {/* 5. Best Sellers Carousel */}
      {bestSellers.length > 0 ? (
        <section id="produits" className="boutique-container py-20 lg:py-28">
        <Reveal className="mb-10 flex items-end justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
              La sélection El Amine
            </span>
            <h2 className="mt-3.5 font-serif text-[40px] font-medium leading-[1.02] tracking-[-0.025em] text-ink sm:text-[54px]">
              Vos coups de <em>cœur</em>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-body">
              Les créations et packs que nos clients préfèrent.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollBestSellers(-1)}
              aria-label="Produits précédents"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-hairline text-ink transition-colors hover:border-gold-deep hover:text-bronze cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollBestSellers(1)}
              aria-label="Produits suivants"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-hairline text-ink transition-colors hover:border-gold-deep hover:text-bronze cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </Reveal>

        <div
          ref={productsScrollRef}
          className="no-scrollbar flex gap-5 overflow-x-auto snap-x snap-mandatory pb-2"
        >
          {bestSellers.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              currency={settings.currency}
              locale={settings.locale}
              className="flex-[0_0_74%] sm:flex-[0_0_calc((100%-40px)/3)] lg:flex-[0_0_calc((100%-60px)/4)] snap-start"
            />
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/produits"
            className="inline-flex min-h-12 items-center justify-center gap-5 border border-[#d9c5aa] px-7 text-xs font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:border-bronze hover:text-bronze"
          >
            <span>Voir tous nos produits</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
      ) : null}

      {/* 6. Editorial Promo Banner */}
      {settings.promoBannerConfig.enabled ? (
        <section id="promotions" className="boutique-container">
          <div className="relative flex min-h-[350px] sm:min-h-[370px] items-center overflow-hidden bg-[#efe8dc]">
            <Image
              src={promoImageUrl}
              alt={settings.promoBannerConfig.title || "Coffrets et cadeaux El Amine Shop"}
              fill
              sizes="(max-width: 1370px) 100vw, 1370px"
              className="object-cover object-[65%_58%]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,251,244,0.98)_5%,rgba(255,251,244,0.95)_36%,rgba(255,251,244,0.18)_78%)]"
            />
            <div className="relative max-w-[520px] px-7 py-12 sm:px-14 lg:px-20">
              <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
                Offrir, c&apos;est partager
              </span>
              <h2 className="mt-3.5 font-serif text-[38px] font-medium leading-[1.02] tracking-[-0.025em] text-ink sm:text-[52px]">
                {settings.promoBannerConfig.title?.trim() ? (
                  renderEditorialHeading(settings.promoBannerConfig.title)
                ) : (
                  <>
                    Le plaisir d&apos;<em>offrir.</em>
                  </>
                )}
              </h2>
              <p className="mt-4 text-sm leading-[1.8] text-ink-body">
                {settings.promoBannerConfig.subtitle}
              </p>
              <Link
                href={settings.promoBannerConfig.ctaUrl || "/produits?promo=true"}
                className="btn-gold-primary mt-7 inline-flex min-h-[50px] items-center justify-center gap-6 px-6 text-xs font-semibold uppercase tracking-[0.08em]"
              >
                <span>{settings.promoBannerConfig.ctaLabel || "Découvrir nos offres"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* 7. Customer Reviews Carousel */}
      {reviews.length > 0 ? (
        <section className="mt-20 lg:mt-28 bg-cream py-20 lg:py-28">
          <div className="boutique-container">
            <Reveal className="mb-11 text-center">
              <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
                Vos mots nous touchent
              </span>
              <h2 className="mt-3.5 font-serif text-[40px] font-medium leading-[1.02] tracking-[-0.025em] text-ink sm:text-[54px]">
                Vous nous faites <em>sourire.</em>
              </h2>
              <p className="mt-3 text-sm text-ink-body">
                Les retours de nos clients partout en Tunisie.
              </p>
            </Reveal>

            <div className="grid gap-5 md:grid-cols-3">
              {[0, 1, 2].map((offset) => {
                if (offset >= reviews.length) return null;
                const item = reviews[(reviewIndex + offset) % reviews.length];
                return (
                  <article
                    key={`${item.id}-${offset}`}
                    className={`border border-hairline bg-surface p-7 sm:p-8 ${
                      offset > 0 ? "hidden md:block" : ""
                    }`}
                  >
                    <div
                      className="flex items-center gap-1 text-gold-deep"
                      aria-label={`${item.rating} étoiles sur 5`}
                    >
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="h-4 w-4"
                          fill={i < item.rating ? "currentColor" : "none"}
                        />
                      ))}
                    </div>
                    <p className="mt-5 min-h-[78px] text-sm leading-[1.8] text-ink-body">
                      « {item.comment} »
                    </p>
                    <div className="mt-6 flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream font-serif text-xl text-bronze"
                      >
                        {item.authorName.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <strong className="block text-sm font-semibold text-ink">
                          {item.authorName}
                        </strong>
                        <span className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                          <Check className="h-3.5 w-3.5 text-bronze shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {item.authorLocation
                              ? `Client vérifié — ${item.authorLocation}`
                              : "Client vérifié"}
                          </span>
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {reviews.length > 1 ? (
              <div className="mt-8 flex items-center justify-center gap-5 text-xs font-semibold text-bronze">
                <button
                  type="button"
                  onClick={() =>
                    setReviewIndex((prev) => (prev + reviews.length - 1) % reviews.length)
                  }
                  aria-label="Avis précédent"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-hairline text-ink transition-colors hover:border-gold-deep hover:text-bronze cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <span className="tabular-nums">
                  {reviewIndex + 1} / {reviews.length}
                </span>
                <button
                  type="button"
                  onClick={() => setReviewIndex((prev) => (prev + 1) % reviews.length)}
                  aria-label="Avis suivant"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-hairline text-ink transition-colors hover:border-gold-deep hover:text-bronze cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* 8. Reassurance Row */}
      <section className="boutique-container py-12 sm:py-14">
        <div className="grid gap-8 sm:grid-cols-3">
          <div className="flex items-center gap-4 sm:justify-center">
            <Truck className="h-7 w-7 shrink-0 stroke-[1.35] text-gold-deep" aria-hidden="true" />
            <div>
              <strong className="block text-sm font-semibold text-ink">
                Livraison partout en Tunisie
              </strong>
              <span className="mt-1 block text-xs text-ink-muted">
                Offerte dès {formatPrice(settings.freeShippingThreshold, settings.currency, settings.locale)} d&apos;achat
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:justify-center">
            <Wallet className="h-7 w-7 shrink-0 stroke-[1.35] text-gold-deep" aria-hidden="true" />
            <div>
              <strong className="block text-sm font-semibold text-ink">
                Paiement à la livraison
              </strong>
              <span className="mt-1 block text-xs text-ink-muted">
                Commandez en toute tranquillité
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:justify-center">
            <RotateCcw className="h-7 w-7 shrink-0 stroke-[1.35] text-gold-deep" aria-hidden="true" />
            <div>
              <strong className="block text-sm font-semibold text-ink">
                Retours faciles
              </strong>
              <span className="mt-1 block text-xs text-ink-muted">
                Échanges et retours sous 14 jours
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
