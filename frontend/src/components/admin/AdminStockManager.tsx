"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, Check, Package } from "lucide-react";
import type { ProductDTO } from "@alamine/shared";
import { getAdminProducts, updateAdminProduct } from "@/lib/services/admin.service";
import { ApiClientError } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { useAdminToast } from "./AdminToast";
import { cn } from "@/lib/utils";

interface AdminStockManagerProps {
  initialProducts: ProductDTO[];
}

export function AdminStockManager({ initialProducts }: AdminStockManagerProps) {
  const { notify } = useAdminToast();
  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [filter, setFilter] = useState<"alerts" | "out" | "all">("alerts");
  const [draftStocks, setDraftStocks] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const res = await getAdminProducts({ limit: 100, sort: "stock_asc" });
    setProducts(res.items);
  }, []);

  const filtered = products.filter((p) => {
    if (filter === "out") return p.availableStock === 0;
    if (filter === "alerts") return p.availableStock <= p.lowStockThreshold;
    return true;
  });

  const outCount = products.filter((p) => p.availableStock === 0).length;
  const lowCount = products.filter(
    (p) => p.availableStock > 0 && p.availableStock <= p.lowStockThreshold
  ).length;

  async function handleQuickStockSave(product: ProductDTO) {
    const raw = draftStocks[product.id];
    const nextStock = Number.parseInt(raw ?? String(product.stock), 10);
    if (Number.isNaN(nextStock) || nextStock < 0) {
      notify("Quantité invalide.", "error");
      return;
    }

    setSavingId(product.id);
    try {
      await updateAdminProduct(product.id, { stock: nextStock });
      notify(`Stock mis à jour pour « ${product.name} » (${nextStock}).`);
      await reload();
    } catch (err) {
      notify(
        err instanceof ApiClientError ? err.message : "Mise à jour impossible.",
        "error"
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
            Inventaire
          </span>
          <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
            Stock &amp; alertes de rupture
          </h1>
        </div>
        <Link
          href="/admin/produits"
          className="inline-flex min-h-11 items-center border border-hairline bg-surface px-4 text-xs font-semibold text-ink hover:border-bronze"
        >
          Gérer tout le catalogue
        </Link>
      </div>

      {/* Summary Pills */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="border border-danger/30 bg-danger-bg p-4">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-danger">
            En rupture
          </span>
          <p className="mt-1 font-sans text-2xl font-semibold tracking-tight tabular-nums text-danger">
            {outCount}
          </p>
        </div>
        <div className="border border-warning/30 bg-warning-bg p-4">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-warning">
            Stock faible
          </span>
          <p className="mt-1 font-sans text-2xl font-semibold tracking-tight tabular-nums text-warning">
            {lowCount}
          </p>
        </div>
        <div className="border border-hairline bg-surface p-4">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
            Articles suivis
          </span>
          <p className="mt-1 font-sans text-2xl font-semibold tracking-tight tabular-nums text-ink">
            {products.length}
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "alerts", label: `Alertes (${outCount + lowCount})` },
            { key: "out", label: `Ruptures (${outCount})` },
            { key: "all", label: `Tout l'inventaire (${products.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={cn(
              "min-h-10 border px-4 text-xs font-semibold transition-colors cursor-pointer",
              filter === tab.key
                ? "border-ink bg-ink text-cream"
                : "border-hairline bg-surface text-ink hover:border-bronze"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Stock Table */}
      <div className="border border-hairline bg-surface overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-hairline bg-cream text-xs uppercase tracking-[0.08em] text-ink-muted">
            <tr>
              <th className="px-4 py-3.5 text-start font-semibold">Article</th>
              <th className="px-4 py-3.5 text-start font-semibold">Type</th>
              <th className="px-4 py-3.5 text-center font-semibold">Stock actuel</th>
              <th className="px-4 py-3.5 text-center font-semibold">Seuil alerte</th>
              <th className="px-4 py-3.5 text-end font-semibold">Mise à jour rapide</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-success">
                  Aucune alerte de stock dans cette vue.
                </td>
              </tr>
            ) : (
              filtered.map((product) => {
                const isDirectEditable =
                  (!product.isPack && product.variants.length === 0) ||
                  (product.isPack && product.packStockMode === "DEDICATED");
                const isOut = product.availableStock === 0;
                const isLow =
                  product.availableStock > 0 &&
                  product.availableStock <= product.lowStockThreshold;
                const draftVal = draftStocks[product.id] ?? String(product.stock);

                return (
                  <tr key={product.id} className="hover:bg-cream/35">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-10 shrink-0 overflow-hidden bg-subtle border border-hairline">
                          {product.images[0]?.url ? (
                            <Image
                              src={product.images[0].url}
                              alt={product.name}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-ink">{product.name}</p>
                          <p className="text-xs text-ink-muted">
                            {product.sku} • {product.category.name}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-xs text-ink-body">
                      {product.isPack
                        ? product.packStockMode === "DERIVED"
                          ? "Pack (stock dérivé)"
                          : "Pack (stock dédié)"
                        : product.variants.length > 0
                          ? `${product.variants.length} variantes`
                          : "Produit simple"}
                    </td>

                    <td className="px-4 py-3 text-center">
                      <Badge variant={isOut ? "danger" : isLow ? "warning" : "success"}>
                        {isOut ? (
                          <span className="inline-flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Rupture (0)
                          </span>
                        ) : (
                          product.availableStock
                        )}
                      </Badge>
                    </td>

                    <td className="px-4 py-3 text-center text-xs tabular-nums text-ink-muted">
                      {product.lowStockThreshold}
                    </td>

                    <td className="px-4 py-3 text-end">
                      {isDirectEditable ? (
                        <div className="inline-flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={draftVal}
                            onChange={(e) =>
                              setDraftStocks((prev) => ({
                                ...prev,
                                [product.id]: e.target.value,
                              }))
                            }
                            aria-label={`Nouveau stock pour ${product.name}`}
                            className="h-10 w-20 border border-hairline bg-surface px-2.5 text-center text-xs tabular-nums focus:border-bronze focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={savingId === product.id}
                            onClick={() => void handleQuickStockSave(product)}
                            className="inline-flex h-10 items-center gap-1.5 bg-ink px-3.5 text-xs font-semibold text-cream hover:bg-bronze disabled:opacity-50 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Valider</span>
                          </button>
                        </div>
                      ) : (
                        <Link
                          href="/admin/produits"
                          className="inline-flex min-h-10 items-center gap-1.5 border border-hairline bg-cream px-3 text-xs font-semibold text-bronze hover:border-bronze"
                        >
                          <Package className="h-3.5 w-3.5" />
                          <span>
                            {product.isPack ? "Gérer composants" : "Gérer variantes"}
                          </span>
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
