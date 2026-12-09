"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Loader2, Plus, Trash2, Upload } from "lucide-react";
import type {
  AttributeType,
  CategorySummaryDTO,
  PackStockMode,
  ProductDTO,
} from "@alamine/shared";
import {
  createAdminProduct,
  updateAdminProduct,
  uploadAdminImage,
  type AdminProductPayload,
} from "@/lib/services/admin.service";
import { ApiClientError } from "@/lib/api-client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAdminToast } from "./AdminToast";
import { VariantColorPicker } from "./VariantColorPicker";

interface AdminProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingProduct: ProductDTO | null;
  categories: CategorySummaryDTO[];
  allProducts: ProductDTO[];
  onSaved: () => Promise<void> | void;
}

const ATTRIBUTE_TYPE_LABELS: Record<AttributeType, string> = {
  COLOR: "Couleur",
  MATERIAL: "Matière",
  AGE: "Âge",
  OCCASION: "Occasion",
  TAG: "Tag",
};

export function AdminProductFormDialog({
  open,
  onOpenChange,
  editingProduct,
  categories,
  allProducts,
  onSaved,
}: AdminProductFormDialogProps) {
  const { notify } = useAdminToast();
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const flatCategoryOptions = useMemo(() => {
    const options: Array<{ id: string; label: string }> = [];
    for (const gamme of categories) {
      if (gamme.children && gamme.children.length > 0) {
        for (const sub of gamme.children) {
          options.push({ id: sub.id, label: `${gamme.name} — ${sub.name}` });
        }
      } else {
        options.push({ id: gamme.id, label: gamme.name });
      }
    }
    return options;
  }, [categories]);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPack, setIsPack] = useState(false);
  const [packStockMode, setPackStockMode] = useState<PackStockMode>("DERIVED");
  const [images, setImages] = useState<Array<{ url: string; altText: string }>>([]);
  const [variants, setVariants] = useState<
    Array<{
      sku: string;
      label: string;
      color: string;
      colorHex: string;
      size: string;
      priceOverride: string;
      stock: string;
      isActive: boolean;
    }>
  >([]);
  const [attributes, setAttributes] = useState<
    Array<{ type: AttributeType; value: string }>
  >([]);
  const [newAttrType, setNewAttrType] = useState<AttributeType>("COLOR");
  const [newAttrValue, setNewAttrValue] = useState("");
  const [packItems, setPackItems] = useState<
    Array<{ componentProductId: string; quantity: number }>
  >([]);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (editingProduct) {
      setName(editingProduct.name);
      setSku(editingProduct.sku);
      setCategoryId(editingProduct.category.id);
      setShortDescription(editingProduct.shortDescription);
      setDescription(editingProduct.description);
      setPrice(String(editingProduct.price));
      setCompareAtPrice(
        editingProduct.compareAtPrice !== null ? String(editingProduct.compareAtPrice) : ""
      );
      setStock(String(editingProduct.stock));
      setLowStockThreshold(String(editingProduct.lowStockThreshold));
      setIsActive(editingProduct.isActive);
      setIsFeatured(editingProduct.isFeatured);
      setIsPack(editingProduct.isPack);
      setPackStockMode(editingProduct.packStockMode);
      setImages(
        editingProduct.images.map((i) => ({ url: i.url, altText: i.altText }))
      );
      setVariants(
        editingProduct.variants.map((v) => ({
          sku: v.sku,
          label: v.label,
          color: v.color ?? "",
          colorHex: v.colorHex ?? "",
          size: v.size ?? "",
          priceOverride: v.priceOverride !== null ? String(v.priceOverride) : "",
          stock: String(v.stock),
          isActive: v.isActive,
        }))
      );
      setAttributes(
        editingProduct.attributes.map((a) => ({ type: a.type, value: a.value }))
      );
      setPackItems(
        editingProduct.packItems.map((pi) => ({
          componentProductId: pi.componentProduct.id,
          quantity: pi.quantity,
        }))
      );
    } else {
      setName("");
      setSku("");
      setCategoryId(flatCategoryOptions[0]?.id ?? "");
      setShortDescription("");
      setDescription("");
      setPrice("");
      setCompareAtPrice("");
      setStock("10");
      setLowStockThreshold("5");
      setIsActive(true);
      setIsFeatured(false);
      setIsPack(false);
      setPackStockMode("DERIVED");
      setImages([]);
      setVariants([]);
      setAttributes([]);
      setPackItems([]);
    }
  }, [open, editingProduct, flatCategoryOptions]);

  const availableComponents = useMemo(
    () =>
      allProducts.filter(
        (p) => !p.isPack && (!editingProduct || p.id !== editingProduct.id)
      ),
    [allProducts, editingProduct]
  );

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setFormError(null);
    try {
      const uploaded = await uploadAdminImage(file);
      setImages((prev) => [...prev, { url: uploaded.url, altText: name || "Image produit" }]);
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : "Erreur lors de l'envoi de l'image."
      );
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  }

  function handleAddAttribute() {
    const clean = newAttrValue.trim();
    if (!clean) return;
    setAttributes((prev) => [...prev, { type: newAttrType, value: clean }]);
    setNewAttrValue("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsedPrice = Number(price.trim().replace(",", "."));
    if (!name.trim() || !sku.trim() || !categoryId || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setFormError("Veuillez renseigner le nom, le SKU, la catégorie et un prix valide.");
      return;
    }

    const parsedCompareAt =
      compareAtPrice.trim() !== "" ? Number(compareAtPrice.trim().replace(",", ".")) : null;

    const payload: AdminProductPayload = {
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      categoryId,
      shortDescription: shortDescription.trim() || name.trim(),
      description: description.trim() || shortDescription.trim() || name.trim(),
      price: parsedPrice,
      compareAtPrice:
        parsedCompareAt !== null && !Number.isNaN(parsedCompareAt) && parsedCompareAt > 0
          ? parsedCompareAt
          : null,
      stock: Math.max(0, Number.parseInt(stock || "0", 10) || 0),
      lowStockThreshold: Math.max(0, Number.parseInt(lowStockThreshold || "5", 10) || 5),
      isActive,
      isFeatured,
      isPack,
      packStockMode,
      images,
      variants: isPack
        ? []
        : variants
            .filter((v) => v.sku.trim() && v.label.trim())
            .map((v) => ({
              sku: v.sku.trim().toUpperCase(),
              label: v.label.trim(),
              color: v.color.trim() || null,
              colorHex: /^#[0-9a-fA-F]{6}$/.test(v.colorHex.trim())
                ? v.colorHex.trim()
                : null,
              size: v.size.trim() || null,
              priceOverride:
                v.priceOverride.trim() !== "" && !Number.isNaN(Number(v.priceOverride))
                  ? Number(v.priceOverride)
                  : null,
              stock: Math.max(0, Number.parseInt(v.stock || "0", 10) || 0),
              isActive: v.isActive,
            })),
      attributes,
      packItems: isPack
        ? packItems.filter((pi) => pi.componentProductId && pi.quantity > 0)
        : [],
    };

    setSubmitting(true);
    try {
      if (editingProduct) {
        await updateAdminProduct(editingProduct.id, payload);
        notify("Produit mis à jour avec succès.");
      } else {
        await createAdminProduct(payload);
        notify("Nouveau produit créé avec succès.");
      }
      onOpenChange(false);
      await onSaved();
    } catch (err) {
      if (err instanceof ApiClientError && err.details && Object.keys(err.details).length > 0) {
        const detailsText = Object.entries(err.details)
          .flatMap(([field, msgs]) => msgs.map((m) => `${field} : ${m}`))
          .join(" • ");
        setFormError(`${err.message} (${detailsText})`);
      } else {
        setFormError(
          err instanceof ApiClientError
            ? err.message
            : "Impossible d'enregistrer le produit."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-3xl">
            {editingProduct ? "Modifier le produit" : "Nouveau produit"}
          </DialogTitle>
          <DialogDescription>
            Renseignez les informations, images WebP, variantes couleur/taille, attributs ou composition de pack.
          </DialogDescription>
        </DialogHeader>

        {formError ? (
          <div
            role="alert"
            className="mb-4 border border-danger/35 bg-danger-bg p-3 text-xs text-danger"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Core Fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Nom du produit *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-bronze focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Référence (SKU) *
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="ALM-CUI-010"
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm uppercase text-ink focus:border-bronze focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Catégorie *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3 text-sm text-ink focus:border-bronze focus:outline-none"
              >
                {flatCategoryOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Prix (TND) *
              </label>
              <input
                type="number"
                step="0.001"
                min="0.001"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm tabular-nums text-ink focus:border-bronze focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Ancien prix barré (optionnel)
              </label>
              <input
                type="number"
                step="0.001"
                min="0"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm tabular-nums text-ink focus:border-bronze focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Stock {isPack && packStockMode === "DERIVED" ? "(calculé auto)" : ""}
              </label>
              <input
                type="number"
                min="0"
                disabled={(!isPack && variants.length > 0) || (isPack && packStockMode === "DERIVED")}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm tabular-nums text-ink disabled:bg-cream disabled:text-ink-muted focus:border-bronze focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Seuil alerte stock faible
              </label>
              <input
                type="number"
                min="0"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm tabular-nums text-ink focus:border-bronze focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Accroche courte *
              </label>
              <input
                type="text"
                required
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-bronze focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Description complète *
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-hairline bg-surface p-3.5 text-sm text-ink focus:border-bronze focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap gap-6 pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-bronze"
                />
                <span>Visible en boutique</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-bronze"
                />
                <span>Mettre en vedette (Coups de cœur)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={isPack}
                  onChange={(e) => setIsPack(e.target.checked)}
                  className="h-4 w-4 accent-bronze"
                />
                <span>Cet article est un Pack (lot de produits)</span>
              </label>
            </div>
          </div>

          {/* Images Multi-Upload */}
          <div className="border-t border-hairline pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-bronze">
                Galerie d&apos;images (WebP auto)
              </span>
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 border border-hairline bg-cream px-3.5 text-xs font-semibold text-ink hover:border-bronze">
                {uploadingImg ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-bronze" />
                ) : (
                  <Upload className="h-3.5 w-3.5 text-bronze" />
                )}
                <span>Ajouter une image</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {images.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {images.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className="relative border border-hairline bg-cream p-1.5"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-subtle">
                      <Image
                        src={img.url}
                        alt={img.altText || name}
                        fill
                        sizes="120px"
                        className="object-cover"
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-xs">
                      <span className="text-ink-muted">
                        {idx === 0 ? "Principale" : `#${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Retirer l'image"
                        className="p-1 text-danger hover:bg-danger-bg cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-muted">Aucune image ajoutée pour le moment.</p>
            )}
          </div>

          {/* Either Pack Builder OR Variants Builder */}
          {isPack ? (
            <div className="border-t border-hairline pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-bronze">
                  Composition du Pack
                </span>
                <select
                  value={packStockMode}
                  onChange={(e) => setPackStockMode(e.target.value as PackStockMode)}
                  className="h-10 border border-hairline bg-surface px-3 text-xs text-ink"
                >
                  <option value="DERIVED">Stock dérivé des composants</option>
                  <option value="DEDICATED">Stock propre dédié au pack</option>
                </select>
              </div>

              {packItems.map((pi, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    value={pi.componentProductId}
                    onChange={(e) =>
                      setPackItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, componentProductId: e.target.value } : row
                        )
                      )
                    }
                    className="h-10 flex-1 border border-hairline bg-surface px-3 text-xs text-ink"
                  >
                    <option value="">Choisir un article...</option>
                    {availableComponents.map((comp) => (
                      <option key={comp.id} value={comp.id}>
                        {comp.name} ({comp.price} TND)
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={pi.quantity}
                    onChange={(e) =>
                      setPackItems((prev) =>
                        prev.map((row, i) =>
                          i === idx
                            ? { ...row, quantity: Math.max(1, Number(e.target.value) || 1) }
                            : row
                        )
                      )
                    }
                    className="h-10 w-20 border border-hairline bg-surface px-2.5 text-xs text-center tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPackItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Retirer ce composant"
                    className="inline-flex h-10 w-10 items-center justify-center border border-hairline text-danger hover:bg-danger-bg cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setPackItems((prev) => [
                    ...prev,
                    { componentProductId: availableComponents[0]?.id ?? "", quantity: 1 },
                  ])
                }
                className="inline-flex min-h-10 items-center gap-2 border border-hairline bg-cream px-3.5 text-xs font-semibold text-ink hover:border-bronze cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-bronze" />
                <span>Ajouter un produit au pack</span>
              </button>
            </div>
          ) : (
            <div className="border-t border-hairline pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-bronze">
                  Variantes (Couleur / Taille)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setVariants((prev) => [
                      ...prev,
                      {
                        sku: `${sku || "SKU"}-V${prev.length + 1}`,
                        label: "",
                        color: "",
                        colorHex: "#D99A35",
                        size: "",
                        priceOverride: "",
                        stock: "10",
                        isActive: true,
                      },
                    ])
                  }
                  className="inline-flex min-h-10 items-center gap-2 border border-hairline bg-cream px-3.5 text-xs font-semibold text-ink hover:border-bronze cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-bronze" />
                  <span>Ajouter une variante</span>
                </button>
              </div>

              {variants.map((variant, idx) => (
                <div
                  key={idx}
                  className="grid gap-2 border border-hairline bg-cream/50 p-3 sm:grid-cols-6"
                >
                  <input
                    type="text"
                    placeholder="Libellé (ex. Doré — 500 ml)"
                    value={variant.label}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((v, i) => (i === idx ? { ...v, label: e.target.value } : v))
                      )
                    }
                    className="h-10 sm:col-span-2 border border-hairline bg-surface px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="SKU variante"
                    value={variant.sku}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((v, i) =>
                          i === idx ? { ...v, sku: e.target.value.toUpperCase() } : v
                        )
                      )
                    }
                    className="h-10 border border-hairline bg-surface px-2.5 text-xs uppercase"
                  />
                  <VariantColorPicker
                    value={variant.colorHex}
                    colorName={variant.color}
                    onChange={(hex, presetName) =>
                      setVariants((prev) =>
                        prev.map((v, i) =>
                          i === idx
                            ? {
                                ...v,
                                colorHex: hex,
                                color: presetName !== undefined ? presetName : v.color,
                                label: !v.label.trim() && presetName ? presetName : v.label,
                              }
                            : v
                        )
                      )
                    }
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Stock"
                    value={variant.stock}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((v, i) => (i === idx ? { ...v, stock: e.target.value } : v))
                      )
                    }
                    className="h-10 border border-hairline bg-surface px-2.5 text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Supprimer la variante"
                    className="inline-flex h-10 items-center justify-center border border-hairline bg-surface text-danger hover:bg-danger-bg cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Attributes / Tags */}
          <div className="border-t border-hairline pt-5 space-y-3">
            <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-bronze">
              Attributs &amp; tags de filtrage
            </span>
            <div className="flex flex-wrap gap-2">
              <select
                value={newAttrType}
                onChange={(e) => setNewAttrType(e.target.value as AttributeType)}
                className="h-10 border border-hairline bg-surface px-3 text-xs"
              >
                {(Object.keys(ATTRIBUTE_TYPE_LABELS) as AttributeType[]).map((type) => (
                  <option key={type} value={type}>
                    {ATTRIBUTE_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Ex. Céramique, Doré, 0-3 ans, Mariage..."
                value={newAttrValue}
                onChange={(e) => setNewAttrValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddAttribute();
                  }
                }}
                className="h-10 flex-1 min-w-[180px] border border-hairline bg-surface px-3 text-xs"
              />
              <button
                type="button"
                onClick={handleAddAttribute}
                className="h-10 border border-ink bg-ink px-4 text-xs font-semibold text-cream cursor-pointer"
              >
                Ajouter
              </button>
            </div>

            {attributes.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {attributes.map((attr, idx) => (
                  <span
                    key={`${attr.type}-${attr.value}-${idx}`}
                    className="inline-flex items-center gap-2 border border-hairline bg-cream px-2.5 py-1 text-xs"
                  >
                    <strong className="text-bronze">{ATTRIBUTE_TYPE_LABELS[attr.type]}:</strong>
                    <span>{attr.value}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttributes((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Retirer ${attr.value}`}
                      className="text-ink-muted hover:text-danger cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
              className="rounded-none"
            >
              Annuler
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={submitting}
              className="rounded-none"
            >
              {submitting
                ? "Enregistrement..."
                : editingProduct
                  ? "Enregistrer les modifications"
                  : "Créer le produit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
