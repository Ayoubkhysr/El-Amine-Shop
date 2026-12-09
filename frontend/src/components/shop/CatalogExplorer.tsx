"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, SlidersHorizontal, Sparkles, X } from "lucide-react";
import type {
  CatalogResponseDTO,
  CategorySummaryDTO,
  PublicSiteSettingsDTO,
} from "@alamine/shared";
import {
  getCatalogProducts,
  type CatalogQueryParams,
} from "@/lib/services/storefront.service";
import { ProductCard } from "./ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface CatalogExplorerProps {
  initialData: CatalogResponseDTO;
  categories: CategorySummaryDTO[];
  settings: PublicSiteSettingsDTO;
  lockedGammeSlug?: string;
  lockedCategorySlug?: string;
  lockedPromo?: boolean;
  initialSearch?: string;
  sectionEyebrow: string;
  sectionTitle: React.ReactNode;
  sectionSubtitle?: string;
  useH1?: boolean;
}

export function CatalogExplorer({
  initialData,
  categories,
  settings,
  lockedGammeSlug,
  lockedCategorySlug,
  lockedPromo = false,
  initialSearch = "",
  sectionEyebrow,
  sectionTitle,
  sectionSubtitle,
  useH1 = false,
}: CatalogExplorerProps) {
  const [data, setData] = useState<CatalogResponseDTO>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [selectedGamme, setSelectedGamme] = useState<string>(lockedGammeSlug ?? "");
  const [selectedCategory, setSelectedCategory] = useState<string>(
    lockedCategorySlug ?? ""
  );
  const [searchTerm, setSearchTerm] = useState<string>(initialSearch);
  const [promoOnly, setPromoOnly] = useState<boolean>(lockedPromo);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedMaterial, setSelectedMaterial] = useState<string>("");
  const [selectedAge, setSelectedAge] = useState<string>("");
  const [selectedOccasion, setSelectedOccasion] = useState<string>("");
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [sort, setSort] = useState<"popular" | "newest" | "price_asc" | "price_desc">(
    "popular"
  );
  const [page, setPage] = useState<number>(1);
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    setData(initialData);
    setSelectedGamme(lockedGammeSlug ?? "");
    setSelectedCategory(lockedCategorySlug ?? "");
    setSearchTerm(initialSearch);
    setPromoOnly(lockedPromo);
    setPage(1);
    setHasInteracted(false);
  }, [initialData, lockedGammeSlug, lockedCategorySlug, initialSearch, lockedPromo]);

  const activeGammeObj = useMemo(
    () => categories.find((c) => c.slug === (lockedGammeSlug || selectedGamme)) ?? null,
    [categories, lockedGammeSlug, selectedGamme]
  );

  const fetchFiltered = useCallback(
    async (overrides?: Partial<CatalogQueryParams>) => {
      setIsLoading(true);
      setError(null);
      try {
        const params: CatalogQueryParams = {
          gamme: lockedGammeSlug || selectedGamme || undefined,
          category: lockedCategorySlug || selectedCategory || undefined,
          search: searchTerm.trim() || undefined,
          promo: lockedPromo || promoOnly ? true : undefined,
          inStock: inStockOnly ? true : undefined,
          color: selectedColor || undefined,
          material: selectedMaterial || undefined,
          age: selectedAge || undefined,
          occasion: selectedOccasion || undefined,
          minPrice: minPrice !== "" && !Number.isNaN(Number(minPrice)) ? Number(minPrice) : undefined,
          maxPrice: maxPrice !== "" && !Number.isNaN(Number(maxPrice)) ? Number(maxPrice) : undefined,
          sort,
          page,
          limit: 12,
          ...overrides,
        };
        const result = await getCatalogProducts(params);
        setData(result);
      } catch {
        setError("Impossible de charger les articles pour le moment. Veuillez réessayer.");
      } finally {
        setIsLoading(false);
      }
    },
    [
      lockedGammeSlug,
      selectedGamme,
      lockedCategorySlug,
      selectedCategory,
      searchTerm,
      lockedPromo,
      promoOnly,
      inStockOnly,
      selectedColor,
      selectedMaterial,
      selectedAge,
      selectedOccasion,
      minPrice,
      maxPrice,
      sort,
      page,
    ]
  );

  useEffect(() => {
    if (!hasInteracted) return;
    const timer = window.setTimeout(() => {
      void fetchFiltered();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [hasInteracted, fetchFiltered]);

  function resetAllFilters() {
    setHasInteracted(true);
    if (!lockedGammeSlug) setSelectedGamme("");
    if (!lockedCategorySlug) setSelectedCategory("");
    if (!lockedPromo) setPromoOnly(false);
    setSearchTerm("");
    setInStockOnly(false);
    setSelectedColor("");
    setSelectedMaterial("");
    setSelectedAge("");
    setSelectedOccasion("");
    setMinPrice("");
    setMaxPrice("");
    setSort("popular");
    setPage(1);
  }

  const activeChips = useMemo(() => {
    const chips: Array<{ label: string; clear: () => void }> = [];
    if (!lockedGammeSlug && selectedGamme) {
      const name = categories.find((c) => c.slug === selectedGamme)?.name ?? selectedGamme;
      chips.push({
        label: `Gamme : ${name}`,
        clear: () => {
          setHasInteracted(true);
          setSelectedGamme("");
          setSelectedCategory("");
          setPage(1);
        },
      });
    }
    if (!lockedCategorySlug && selectedCategory) {
      const subName =
        categories
          .flatMap((g) => g.children ?? [])
          .find((s) => s.slug === selectedCategory)?.name ?? selectedCategory;
      chips.push({
        label: `Catégorie : ${subName}`,
        clear: () => {
          setHasInteracted(true);
          setSelectedCategory("");
          setPage(1);
        },
      });
    }
    if (searchTerm.trim()) {
      chips.push({
        label: `Recherche : « ${searchTerm.trim()} »`,
        clear: () => {
          setHasInteracted(true);
          setSearchTerm("");
          setPage(1);
        },
      });
    }
    if (!lockedPromo && promoOnly) {
      chips.push({
        label: "Promotions uniquement",
        clear: () => {
          setHasInteracted(true);
          setPromoOnly(false);
          setPage(1);
        },
      });
    }
    if (inStockOnly) {
      chips.push({
        label: "En stock uniquement",
        clear: () => {
          setHasInteracted(true);
          setInStockOnly(false);
          setPage(1);
        },
      });
    }
    if (selectedColor) {
      chips.push({
        label: `Couleur : ${selectedColor}`,
        clear: () => {
          setHasInteracted(true);
          setSelectedColor("");
          setPage(1);
        },
      });
    }
    if (selectedMaterial) {
      chips.push({
        label: `Matière : ${selectedMaterial}`,
        clear: () => {
          setHasInteracted(true);
          setSelectedMaterial("");
          setPage(1);
        },
      });
    }
    if (selectedAge) {
      chips.push({
        label: `Âge : ${selectedAge}`,
        clear: () => {
          setHasInteracted(true);
          setSelectedAge("");
          setPage(1);
        },
      });
    }
    if (selectedOccasion) {
      chips.push({
        label: `Occasion : ${selectedOccasion}`,
        clear: () => {
          setHasInteracted(true);
          setSelectedOccasion("");
          setPage(1);
        },
      });
    }
    if (minPrice !== "" || maxPrice !== "") {
      chips.push({
        label: `Prix : ${minPrice || "0"} – ${maxPrice || "∞"} ${settings.currency}`,
        clear: () => {
          setHasInteracted(true);
          setMinPrice("");
          setMaxPrice("");
          setPage(1);
        },
      });
    }
    return chips;
  }, [
    lockedGammeSlug,
    selectedGamme,
    lockedCategorySlug,
    selectedCategory,
    searchTerm,
    lockedPromo,
    promoOnly,
    inStockOnly,
    selectedColor,
    selectedMaterial,
    selectedAge,
    selectedOccasion,
    minPrice,
    maxPrice,
    categories,
    settings.currency,
  ]);

  const filterSidebarContent = (
    <div className="space-y-7">
      {/* Sub-categories if a gamme is active */}
      {!lockedCategorySlug && activeGammeObj && (activeGammeObj.children?.length ?? 0) > 0 ? (
        <div>
          <h3 className="font-serif text-xl font-medium text-ink">Sous-catégories</h3>
          <div className="mt-3 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                setSelectedCategory("");
                setPage(1);
              }}
              className={cn(
                "min-h-11 px-3 text-start text-xs font-medium transition-colors border cursor-pointer",
                selectedCategory === ""
                  ? "bg-ink text-cream border-ink"
                  : "border-hairline text-ink hover:bg-cream"
              )}
            >
              Tout voir dans {activeGammeObj.name}
            </button>
            {activeGammeObj.children!.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  setHasInteracted(true);
                  setSelectedCategory(sub.slug === selectedCategory ? "" : sub.slug);
                  setPage(1);
                }}
                className={cn(
                  "flex min-h-11 items-center justify-between px-3 text-start text-xs font-medium transition-colors border cursor-pointer",
                  selectedCategory === sub.slug
                    ? "bg-ink text-cream border-ink"
                    : "border-hairline text-ink hover:bg-cream"
                )}
              >
                <span>{sub.name}</span>
                <span className="tabular-nums opacity-80">{sub.productCount}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Price Filter */}
      <div>
        <h3 className="font-serif text-xl font-medium text-ink">
          Prix ({settings.currency})
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="filter-min-price" className="block text-xs text-ink-muted mb-1">
              Min
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              inputMode="decimal"
              value={minPrice}
              placeholder={String(data.facets.priceRange.min)}
              onChange={(e) => {
                setHasInteracted(true);
                setMinPrice(e.target.value);
                setPage(1);
              }}
              className="h-11 w-full border border-hairline bg-surface px-3 text-xs text-ink focus:border-bronze focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="block text-xs text-ink-muted mb-1">
              Max
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              inputMode="decimal"
              value={maxPrice}
              placeholder={String(data.facets.priceRange.max)}
              onChange={(e) => {
                setHasInteracted(true);
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              className="h-11 w-full border border-hairline bg-surface px-3 text-xs text-ink focus:border-bronze focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Availability & Promo toggles */}
      <div className="space-y-2.5 border-t border-hairline pt-6">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-xs font-medium text-ink">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setHasInteracted(true);
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4.5 w-4.5 accent-bronze"
          />
          <span>En stock uniquement</span>
        </label>

        {!lockedPromo ? (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={promoOnly}
              onChange={(e) => {
                setHasInteracted(true);
                setPromoOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4.5 w-4.5 accent-bronze"
            />
            <span>En promotion uniquement</span>
          </label>
        ) : null}
      </div>

      {/* Attribute Facets: Color, Material, Occasion, Age */}
      {data.facets.colors.length > 0 ? (
        <div className="border-t border-hairline pt-6">
          <h3 className="font-serif text-xl font-medium text-ink">Couleur</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.facets.colors.map((facet) => {
              const active = selectedColor === facet.slug;
              return (
                <button
                  key={facet.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setHasInteracted(true);
                    setSelectedColor(active ? "" : facet.slug);
                    setPage(1);
                  }}
                  className={cn(
                    "min-h-11 px-3 text-xs font-medium border transition-colors cursor-pointer",
                    active
                      ? "bg-ink text-cream border-ink"
                      : "border-hairline text-ink hover:border-bronze"
                  )}
                >
                  {facet.value}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {data.facets.materials.length > 0 ? (
        <div className="border-t border-hairline pt-6">
          <h3 className="font-serif text-xl font-medium text-ink">Matière</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.facets.materials.map((facet) => {
              const active = selectedMaterial === facet.slug;
              return (
                <button
                  key={facet.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setHasInteracted(true);
                    setSelectedMaterial(active ? "" : facet.slug);
                    setPage(1);
                  }}
                  className={cn(
                    "min-h-11 px-3 text-xs font-medium border transition-colors cursor-pointer",
                    active
                      ? "bg-ink text-cream border-ink"
                      : "border-hairline text-ink hover:border-bronze"
                  )}
                >
                  {facet.value}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {data.facets.occasions.length > 0 ? (
        <div className="border-t border-hairline pt-6">
          <h3 className="font-serif text-xl font-medium text-ink">Occasion</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.facets.occasions.map((facet) => {
              const active = selectedOccasion === facet.slug;
              return (
                <button
                  key={facet.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setHasInteracted(true);
                    setSelectedOccasion(active ? "" : facet.slug);
                    setPage(1);
                  }}
                  className={cn(
                    "min-h-11 px-3 text-xs font-medium border transition-colors cursor-pointer",
                    active
                      ? "bg-ink text-cream border-ink"
                      : "border-hairline text-ink hover:border-bronze"
                  )}
                >
                  {facet.value}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {data.facets.ages.length > 0 ? (
        <div className="border-t border-hairline pt-6">
          <h3 className="font-serif text-xl font-medium text-ink">Âge</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.facets.ages.map((facet) => {
              const active = selectedAge === facet.slug;
              return (
                <button
                  key={facet.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setHasInteracted(true);
                    setSelectedAge(active ? "" : facet.slug);
                    setPage(1);
                  }}
                  className={cn(
                    "min-h-11 px-3 text-xs font-medium border transition-colors cursor-pointer",
                    active
                      ? "bg-ink text-cream border-ink"
                      : "border-hairline text-ink hover:border-bronze"
                  )}
                >
                  {facet.value}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {activeChips.length > 0 ? (
        <button
          type="button"
          onClick={resetAllFilters}
          className="min-h-11 w-full border border-hairline px-4 text-xs font-semibold uppercase tracking-[0.12em] text-bronze hover:border-bronze transition-colors cursor-pointer"
        >
          Réinitialiser les filtres
        </button>
      ) : null}
    </div>
  );

  return (
    <div>
      <section className="boutique-container py-14 sm:py-20">
        {/* Top Heading + Sort */}
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
              {sectionEyebrow}
            </span>
            {useH1 ? (
              <h1 className="mt-3 font-serif text-[38px] font-medium leading-[1.02] tracking-[-0.025em] text-ink sm:text-[52px]">
                {sectionTitle}
              </h1>
            ) : (
              <h2 className="mt-3 font-serif text-[38px] font-medium leading-[1.02] tracking-[-0.025em] text-ink sm:text-[52px]">
                {sectionTitle}
              </h2>
            )}
            {sectionSubtitle ? (
              <p className="mt-3 text-sm text-ink-body">{sectionSubtitle}</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex min-h-11 items-center gap-2 border border-hairline px-4 text-xs font-semibold text-ink hover:border-bronze lg:hidden cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4 text-bronze" aria-hidden="true" />
              <span>Filtres{activeChips.length > 0 ? ` (${activeChips.length})` : ""}</span>
            </button>

            <label className="inline-flex items-center gap-3 text-xs font-medium text-bronze">
              <span className="whitespace-nowrap">Trier par</span>
              <select
                value={sort}
                onChange={(e) => {
                  setHasInteracted(true);
                  setSort(
                    e.target.value as "popular" | "newest" | "price_asc" | "price_desc"
                  );
                  setPage(1);
                }}
                className="min-h-11 border border-hairline bg-surface px-3.5 text-xs font-medium text-ink focus:border-bronze focus:outline-none cursor-pointer"
              >
                <option value="popular">Notre sélection</option>
                <option value="newest">Nouveautés</option>
                <option value="price_asc">Prix croissant</option>
                <option value="price_desc">Prix décroissant</option>
              </select>
            </label>
          </div>
        </div>

        {/* Reference-style Square Gamme Filter Pills */}
        {!lockedGammeSlug && !lockedCategorySlug ? (
          <div
            className="mt-9 flex flex-wrap gap-2.5"
            role="group"
            aria-label="Filtrer les produits par gamme"
          >
            <button
              type="button"
              aria-pressed={selectedGamme === ""}
              onClick={() => {
                setHasInteracted(true);
                setSelectedGamme("");
                setSelectedCategory("");
                setPage(1);
              }}
              className={cn(
                "min-h-11 px-4 text-xs font-medium border transition-colors cursor-pointer",
                selectedGamme === ""
                  ? "bg-ink text-cream border-ink"
                  : "border-hairline text-ink hover:bg-ink hover:text-cream hover:border-ink"
              )}
            >
              Toutes
            </button>
            {categories.map((gamme) => {
              const active = selectedGamme === gamme.slug;
              return (
                <button
                  key={gamme.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setHasInteracted(true);
                    setSelectedGamme(active ? "" : gamme.slug);
                    setSelectedCategory("");
                    setPage(1);
                  }}
                  className={cn(
                    "min-h-11 px-4 text-xs font-medium border transition-colors cursor-pointer",
                    active
                      ? "bg-ink text-cream border-ink"
                      : "border-hairline text-ink hover:bg-ink hover:text-cream hover:border-ink"
                  )}
                >
                  {gamme.name}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Count & Active Filter Chips */}
        <div className="mt-7 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4 text-xs text-bronze">
          <span className="font-medium tabular-nums">
            {data.pagination.total}{" "}
            {data.pagination.total <= 1 ? "article" : "articles"}
          </span>

          {activeChips.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex min-h-9 items-center gap-1.5 border border-hairline bg-cream px-3 text-xs font-medium text-ink hover:border-bronze cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <X className="h-3.5 w-3.5 text-bronze" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetAllFilters}
                className="min-h-9 px-2 text-xs font-semibold text-bronze underline underline-offset-4 cursor-pointer"
              >
                Tout effacer
              </button>
            </div>
          ) : null}
        </div>

        {/* Main Layout: Sidebar (Desktop) + Product Grid */}
        <div className="grid gap-10 lg:grid-cols-[250px_1fr]">
          <aside className="hidden lg:block" aria-label="Filtres du catalogue">
            {filterSidebarContent}
          </aside>

          <div>
            {error ? (
              <div
                role="alert"
                className="border border-danger/30 bg-danger-bg p-8 text-center text-sm text-danger"
              >
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => void fetchFiltered()}
                  className="mt-4 min-h-11 border border-danger px-5 text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                >
                  Réessayer
                </button>
              </div>
            ) : isLoading ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="space-y-3">
                    <Skeleton className="aspect-[4/5] w-full rounded-none" />
                    <Skeleton className="h-3 w-24 rounded-none" />
                    <Skeleton className="h-5 w-4/5 rounded-none" />
                    <Skeleton className="h-4 w-20 rounded-none" />
                  </div>
                ))}
              </div>
            ) : data.items.length > 0 ? (
              <>
                <div className="grid grid-cols-2 gap-x-3.5 gap-y-9 sm:gap-x-5 md:grid-cols-3">
                  {data.items.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      currency={settings.currency}
                      locale={settings.locale}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {data.pagination.totalPages > 1 ? (
                  <nav
                    aria-label="Pagination du catalogue"
                    className="mt-14 flex items-center justify-center gap-2"
                  >
                    <button
                      type="button"
                      disabled={data.pagination.page <= 1}
                      onClick={() => {
                        setHasInteracted(true);
                        setPage((p) => Math.max(1, p - 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="min-h-11 border border-hairline px-4 text-xs font-semibold text-ink hover:border-bronze disabled:opacity-40 cursor-pointer"
                    >
                      Précédent
                    </button>
                    <span className="px-4 text-xs font-medium tabular-nums text-bronze">
                      Page {data.pagination.page} / {data.pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={data.pagination.page >= data.pagination.totalPages}
                      onClick={() => {
                        setHasInteracted(true);
                        setPage((p) => Math.min(data.pagination.totalPages, p + 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="min-h-11 border border-hairline px-4 text-xs font-semibold text-ink hover:border-bronze disabled:opacity-40 cursor-pointer"
                    >
                      Suivant
                    </button>
                  </nav>
                ) : null}
              </>
            ) : (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-5 border border-hairline p-8 text-center">
                <p className="font-serif text-2xl text-ink">
                  Aucun article ne correspond à ces critères.
                </p>
                <p className="max-w-md text-sm text-ink-body">
                  Essayez d&apos;élargir votre fourchette de prix ou de retirer un filtre actif.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex min-h-11 items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-bronze hover:underline underline-offset-4 cursor-pointer"
                >
                  <span>Voir toute la sélection</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bottom Cream Note Band matching reference .catalogue-note */}
      <section className="bg-cream border-t border-hairline">
        <div className="boutique-container flex flex-wrap items-center justify-center gap-4 py-8 text-sm text-bronze">
          <Sparkles className="h-5 w-5 shrink-0 text-gold-deep" aria-hidden="true" />
          <p className="text-ink-body">
            De jolies pièces choisies avec soin pour chaque moment du quotidien.
          </p>
          <Link
            href={lockedPromo ? "/produits" : "/produits?promo=true"}
            className="inline-flex min-h-11 items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-bronze hover:underline underline-offset-4"
          >
            <span>
              {lockedPromo ? "Voir tous les produits" : "Découvrir les promotions"}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <SheetContent
          side="start"
          className="w-full max-w-sm rounded-none border-e border-hairline bg-surface p-6"
        >
          <div className="mb-6 pe-10">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
              Affiner la sélection
            </span>
            <SheetTitle className="mt-1.5 font-serif text-3xl font-medium text-ink">
              Filtres
            </SheetTitle>
            <SheetDescription className="sr-only">
              Filtrer les articles par catégorie, prix, couleur, matière, âge ou occasion
            </SheetDescription>
          </div>
          <div className="flex-1 overflow-y-auto pe-1">{filterSidebarContent}</div>
          <div className="mt-5 border-t border-hairline pt-4">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="btn-gold-primary flex min-h-12 w-full items-center justify-center text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
            >
              Voir {data.pagination.total}{" "}
              {data.pagination.total <= 1 ? "article" : "articles"}
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
