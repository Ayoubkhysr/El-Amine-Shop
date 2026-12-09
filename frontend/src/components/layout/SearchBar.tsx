"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import type { ProductSuggestionDTO } from "@alamine/shared";
import { getProductSuggestions } from "@/lib/services/storefront.service";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  currency: string;
  locale: string;
  className?: string;
  onNavigate?: () => void;
}

export function SearchBar({ currency, locale, className, onNavigate }: SearchBarProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductSuggestionDTO[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setHasSearched(false);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      try {
        const data = await getProductSuggestions(trimmed, controller.signal);
        setResults(data);
        setHasSearched(true);
        setIsOpen(true);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setResults([]);
          setHasSearched(true);
        }
      } finally {
        setIsLoading(false);
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setIsOpen(false);
    onNavigate?.();
    router.push(`/recherche?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <form onSubmit={handleSubmit} role="search" className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length >= 2) setIsOpen(true);
          }}
          onFocus={() => {
            if (query.trim().length >= 2) setIsOpen(true);
          }}
          placeholder="Rechercher un thermos, vase, veilleuse, pack..."
          role="combobox"
          aria-autocomplete="list"
          aria-label="Rechercher un produit"
          aria-expanded={isOpen}
          aria-controls="search-suggestions-listbox"
          autoComplete="off"
          className="h-11 w-full rounded-full border border-hairline bg-cream/70 ps-10 pe-10 text-sm text-ink placeholder:text-ink-muted/80 transition-colors focus:border-gold-deep focus:bg-surface focus:outline-none"
        />
        {query && !isLoading ? (
          <button
            type="button"
            aria-label="Effacer la recherche"
            onClick={() => {
              setQuery("");
              setResults([]);
              setIsOpen(false);
            }}
            className="absolute top-1/2 end-2.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
        {isLoading ? (
          <Loader2
            className="absolute top-1/2 end-3.5 h-4 w-4 -translate-y-1/2 animate-spin text-bronze"
            aria-hidden="true"
          />
        ) : null}
      </form>

      {isOpen && query.trim().length >= 2 ? (
        <div
          id="search-suggestions-listbox"
          role="listbox"
          className="absolute top-full start-0 end-0 z-50 mt-2 overflow-hidden rounded-xl border border-hairline bg-surface shadow-xl"
        >
          {results.length > 0 ? (
            <>
              <ul className="divide-y divide-hairline/70">
                {results.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/produits/${item.slug}`}
                      onClick={() => {
                        setIsOpen(false);
                        onNavigate?.();
                      }}
                      className="flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-cream"
                    >
                      <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-md border border-hairline bg-cream">
                        {item.imageUrl ? (
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                          {item.isPack ? (
                            <span className="shrink-0 rounded-full bg-gold/25 px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                              Pack
                            </span>
                          ) : null}
                        </div>
                        <p className="truncate text-xs text-ink-muted">{item.categoryName}</p>
                      </div>
                      <div className="text-end shrink-0">
                        <p className="text-sm font-semibold tabular-nums text-bronze">
                          {formatPrice(item.effectivePrice, currency, locale)}
                        </p>
                        {item.originalPrice ? (
                          <p className="text-xs tabular-nums text-ink-muted line-through">
                            {formatPrice(item.originalPrice, currency, locale)}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="border-t border-hairline bg-cream/70 px-4 py-2.5 text-center">
                <Link
                  href={`/recherche?q=${encodeURIComponent(query.trim())}`}
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate?.();
                  }}
                  className="text-xs font-semibold text-bronze hover:underline"
                >
                  Voir tous les résultats pour « {query.trim()} »
                </Link>
              </div>
            </>
          ) : hasSearched && !isLoading ? (
            <div className="px-4 py-5 text-center text-sm text-ink-muted">
              Aucun produit trouvé pour « {query.trim()} ».
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
