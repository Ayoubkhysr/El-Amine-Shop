"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Edit3,
  PackagePlus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import type {
  CategorySummaryDTO,
  PaginatedResult,
  ProductDTO,
} from "@alamine/shared";
import {
  deleteAdminProduct,
  getAdminProducts,
  updateAdminProduct,
} from "@/lib/services/admin.service";
import { ApiClientError } from "@/lib/api-client";
import { formatPrice } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";
import { AdminProductFormDialog } from "./AdminProductFormDialog";
import { useAdminToast } from "./AdminToast";
import { cn } from "@/lib/utils";

interface AdminProductsManagerProps {
  initialData: PaginatedResult<ProductDTO>;
  categories: CategorySummaryDTO[];
  currency: string;
  locale: string;
  initialStockStatus?: "all" | "low" | "out" | "in";
}

export function AdminProductsManager({
  initialData,
  categories,
  currency,
  locale,
  initialStockStatus = "all",
}: AdminProductsManagerProps) {
  const { notify } = useAdminToast();
  const [data, setData] = useState<PaginatedResult<ProductDTO>>(initialData);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [gammeId, setGammeId] = useState("");
  const [stockStatus, setStockStatus] = useState<"all" | "low" | "out" | "in">(
    initialStockStatus
  );
  const [isPackFilter, setIsPackFilter] = useState<"all" | "true" | "false">("all");
  const [sort, setSort] = useState<
    "updated_desc" | "name_asc" | "price_asc" | "price_desc" | "stock_asc" | "sales_desc"
  >("updated_desc");
  const [page, setPage] = useState(1);

  // Inline editing state
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlinePrice, setInlinePrice] = useState("");
  const [inlineStock, setInlineStock] = useState("");
  const [savingInline, setSavingInline] = useState(false);

  // Create/Edit dialog & Delete confirmation
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminProducts({
        search: search.trim() || undefined,
        gammeId: gammeId || undefined,
        stockStatus,
        isPack: isPackFilter,
        sort,
        page,
        limit: 15,
      });
      setData(res);
    } catch {
      notify("Impossible de charger la liste des produits.", "error");
    } finally {
      setLoading(false);
    }
  }, [search, gammeId, stockStatus, isPackFilter, sort, page, notify]);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (!mounted) {
      setMounted(true);
      return;
    }
    const timer = window.setTimeout(() => {
      void loadProducts();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [mounted, loadProducts]);

  function startInlineEdit(product: ProductDTO) {
    setInlineEditId(product.id);
    setInlinePrice(String(product.price));
    setInlineStock(String(product.stock));
  }

  async function saveInlineEdit(product: ProductDTO) {
    const parsedPrice = Number(inlinePrice);
    const parsedStock = Number.parseInt(inlineStock, 10);
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      notify("Veuillez saisir un prix valide.", "error");
      return;
    }

    const canEditStockInline =
      (!product.isPack && product.variants.length === 0) ||
      (product.isPack && product.packStockMode === "DEDICATED");

    setSavingInline(true);
    try {
      await updateAdminProduct(product.id, {
        price: parsedPrice,
        ...(canEditStockInline && !Number.isNaN(parsedStock) && parsedStock >= 0
          ? { stock: parsedStock }
          : {}),
      });
      setInlineEditId(null);
      notify(`« ${product.name} » mis à jour.`);
      await loadProducts();
    } catch (err) {
      notify(
        err instanceof ApiClientError ? err.message : "Erreur lors de la mise à jour.",
        "error"
      );
    } finally {
      setSavingInline(false);
    }
  }

  async function toggleBooleanField(
    product: ProductDTO,
    field: "isActive" | "isFeatured"
  ) {
    try {
      await updateAdminProduct(product.id, { [field]: !product[field] });
      notify(
        field === "isActive"
          ? `Produit ${!product.isActive ? "activé" : "masqué"}.`
          : `Produit ${!product.isFeatured ? "mis en vedette" : "retiré des vedettes"}.`
      );
      await loadProducts();
    } catch {
      notify("Impossible de modifier ce statut.", "error");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminProduct(deleteTarget.id);
      notify(`« ${deleteTarget.name} » supprimé.`);
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      notify(
        err instanceof ApiClientError ? err.message : "Suppression impossible.",
        "error"
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
            Catalogue
          </span>
          <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
            Produits &amp; Packs
          </h1>
        </div>

        <Link
          href="/admin/produits/nouveau"
          className="btn-gold-primary inline-flex min-h-11 items-center gap-2.5 px-5 text-xs font-semibold uppercase tracking-[0.1em] self-start sm:self-auto"
        >
          <PackagePlus className="h-4 w-4" aria-hidden="true" />
          <span>Ajouter un produit</span>
        </Link>
      </div>

      {/* Quick Alert & Type Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: "Tous les stocks" },
            { key: "low", label: "Stock faible" },
            { key: "out", label: "Rupture de stock" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setStockStatus(tab.key);
              setPage(1);
            }}
            className={cn(
              "inline-flex min-h-10 items-center gap-1.5 border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
              stockStatus === tab.key
                ? "border-ink bg-ink text-cream"
                : "border-hairline bg-surface text-ink hover:border-bronze"
            )}
          >
            {tab.key !== "all" ? (
              <AlertTriangle className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            ) : null}
            <span>{tab.label}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={() => {
            setIsPackFilter((prev) => (prev === "true" ? "all" : "true"));
            setPage(1);
          }}
          className={cn(
            "inline-flex min-h-10 items-center border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
            isPackFilter === "true"
              ? "border-bronze bg-bronze text-surface"
              : "border-hairline bg-surface text-ink hover:border-bronze"
          )}
        >
          Packs uniquement
        </button>
      </div>

      {/* Search + Gamme + Sort Bar */}
      <div className="grid gap-3 border border-hairline bg-surface p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search
            className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Rechercher par nom, SKU ou catégorie..."
            aria-label="Rechercher un produit"
            className="h-11 w-full border border-hairline bg-cream/40 ps-9 pe-3 text-xs text-ink focus:border-bronze focus:bg-surface focus:outline-none"
          />
        </div>

        <select
          value={gammeId}
          onChange={(e) => {
            setGammeId(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrer par gamme"
          className="h-11 border border-hairline bg-surface px-3 text-xs text-ink md:col-span-3"
        >
          <option value="">Toutes les gammes</option>
          {categories.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as typeof sort);
            setPage(1);
          }}
          aria-label="Trier les produits"
          className="h-11 border border-hairline bg-surface px-3 text-xs text-ink md:col-span-4"
        >
          <option value="updated_desc">Plus récents</option>
          <option value="name_asc">Nom (A → Z)</option>
          <option value="price_asc">Prix croissant</option>
          <option value="price_desc">Prix décroissant</option>
          <option value="stock_asc">Stock le plus bas</option>
          <option value="sales_desc">Meilleures ventes</option>
        </select>
      </div>

      {/* Products Data Table */}
      <div className="border border-hairline bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-hairline bg-cream text-xs uppercase tracking-[0.08em] text-ink-muted">
              <tr>
                <th className="px-4 py-3.5 text-start font-semibold">Produit</th>
                <th className="px-4 py-3.5 text-start font-semibold">Catégorie</th>
                <th className="px-4 py-3.5 text-end font-semibold">Prix</th>
                <th className="px-4 py-3.5 text-center font-semibold">Stock</th>
                <th className="px-4 py-3.5 text-center font-semibold">Statut</th>
                <th className="px-4 py-3.5 text-end font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-ink-muted">
                    Chargement des produits...
                  </td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-muted">
                    Aucun produit ne correspond à ces filtres.
                  </td>
                </tr>
              ) : (
                data.items.map((product) => {
                  const isEditingInline = inlineEditId === product.id;
                  const canEditStockInline =
                    (!product.isPack && product.variants.length === 0) ||
                    (product.isPack && product.packStockMode === "DEDICATED");
                  const isOut = product.availableStock === 0;
                  const isLow =
                    product.availableStock > 0 &&
                    product.availableStock <= product.lowStockThreshold;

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
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-medium text-ink max-w-[240px]">
                                {product.name}
                              </p>
                              {product.isPack ? (
                                <Badge variant="gold">Pack</Badge>
                              ) : null}
                            </div>
                            <p className="text-xs text-ink-muted">
                              {product.sku}
                              {product.variants.length > 0
                                ? ` • ${product.variants.length} variantes`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-xs text-ink-body">
                        <span className="block font-medium text-ink">
                          {product.category.name}
                        </span>
                        {product.category.parent ? (
                          <span className="text-ink-muted">
                            {product.category.parent.name}
                          </span>
                        ) : null}
                      </td>

                      <td className="px-4 py-3 text-end">
                        {isEditingInline ? (
                          <input
                            type="number"
                            step="0.001"
                            value={inlinePrice}
                            onChange={(e) => setInlinePrice(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") void saveInlineEdit(product);
                              if (e.key === "Escape") setInlineEditId(null);
                            }}
                            aria-label={`Modifier le prix de ${product.name}`}
                            className="h-9 w-24 border border-bronze bg-surface px-2 text-end text-xs tabular-nums"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => startInlineEdit(product)}
                            title="Cliquer pour modifier en ligne"
                            className="text-end font-semibold tabular-nums text-ink hover:text-bronze hover:underline cursor-pointer"
                          >
                            {formatPrice(product.price, currency, locale)}
                          </button>
                        )}
                      </td>

                      <td className="px-4 py-3 text-center">
                        {isEditingInline && canEditStockInline ? (
                          <input
                            type="number"
                            min="0"
                            value={inlineStock}
                            onChange={(e) => setInlineStock(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") void saveInlineEdit(product);
                              if (e.key === "Escape") setInlineEditId(null);
                            }}
                            aria-label={`Modifier le stock de ${product.name}`}
                            className="h-9 w-16 border border-bronze bg-surface px-2 text-center text-xs tabular-nums"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              canEditStockInline
                                ? startInlineEdit(product)
                                : (setEditingProduct(product), setFormOpen(true))
                            }
                            className="cursor-pointer"
                          >
                            <Badge
                              variant={isOut ? "danger" : isLow ? "warning" : "success"}
                            >
                              {isOut ? "Rupture (0)" : product.availableStock}
                            </Badge>
                          </button>
                        )}
                      </td>

                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void toggleBooleanField(product, "isActive")}
                            className={cn(
                              "min-h-8 border px-2.5 text-xs font-semibold cursor-pointer",
                              product.isActive
                                ? "border-success/30 bg-success-bg text-success"
                                : "border-hairline bg-subtle text-ink-muted"
                            )}
                          >
                            {product.isActive ? "Actif" : "Masqué"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleBooleanField(product, "isFeatured")}
                            aria-label={
                              product.isFeatured
                                ? "Retirer des coups de cœur"
                                : "Mettre en coup de cœur"
                            }
                            className={cn(
                              "inline-flex h-8 w-8 items-center justify-center border cursor-pointer",
                              product.isFeatured
                                ? "border-gold-deep bg-cream text-gold-deep"
                                : "border-hairline text-ink-muted hover:text-bronze"
                            )}
                          >
                            <Star
                              className="h-3.5 w-3.5"
                              fill={product.isFeatured ? "currentColor" : "none"}
                            />
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-end">
                        <div className="inline-flex items-center gap-1">
                          {isEditingInline ? (
                            <button
                              type="button"
                              disabled={savingInline}
                              onClick={() => void saveInlineEdit(product)}
                              aria-label="Enregistrer l'édition rapide"
                              className="inline-flex h-9 w-9 items-center justify-center border border-success/40 bg-success-bg text-success cursor-pointer"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setFormOpen(true);
                            }}
                            aria-label={`Modifier ${product.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink hover:border-bronze hover:text-bronze cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            aria-label={`Supprimer ${product.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-danger hover:bg-danger-bg cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-hairline bg-cream/60 px-4 py-3 text-xs text-ink-muted">
          <span className="tabular-nums">
            {data.pagination.total}{" "}
            {data.pagination.total <= 1 ? "produit" : "produits"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={data.pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-9 border border-hairline bg-surface px-3 font-semibold text-ink disabled:opacity-40 cursor-pointer"
            >
              Précédent
            </button>
            <span className="tabular-nums">
              {data.pagination.page} / {data.pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={data.pagination.page >= data.pagination.totalPages}
              onClick={() => setPage((p) => Math.min(data.pagination.totalPages, p + 1))}
              className="min-h-9 border border-hairline bg-surface px-3 font-semibold text-ink disabled:opacity-40 cursor-pointer"
            >
              Suivant
            </button>
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <AdminProductFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingProduct={editingProduct}
        categories={categories}
        allProducts={data.items}
        onSaved={loadProducts}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => (!open ? setDeleteTarget(null) : undefined)}
        title="Supprimer ce produit ?"
        description={
          deleteTarget
            ? `Voulez-vous supprimer définitivement « ${deleteTarget.name} » (${deleteTarget.sku}) ?`
            : ""
        }
        isLoading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
