"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Plus, Trash2, Upload } from "lucide-react";
import type {
  AttributeType,
  CategorySummaryDTO,
  PackStockMode,
  ProductDTO,
} from "@alamine/shared";
import {
  createAdminProduct,
  uploadAdminImage,
  type AdminProductPayload,
} from "@/lib/services/admin.service";
import { ApiClientError } from "@/lib/api-client";
import { useAdminToast } from "./AdminToast";
import { VariantColorPicker } from "./VariantColorPicker";

const ATTRIBUTE_TYPE_LABELS: Record<AttributeType, string> = {
  COLOR: "Couleur",
  MATERIAL: "Matière",
  AGE: "Âge",
  OCCASION: "Occasion",
  TAG: "Tag",
};

const FIELD_LABELS: Record<string, string> = {
  name: "Nom du produit",
  sku: "Référence (SKU)",
  categoryId: "Catégorie",
  shortDescription: "Accroche courte",
  description: "Description complète",
  price: "Prix",
  compareAtPrice: "Ancien prix barré",
  stock: "Stock",
  variants: "Variantes",
  images: "Images",
  attributes: "Tags / Attributs",
  packItems: "Articles du pack",
};

function formatApiError(err: unknown, fallback: string): string {
  if (!(err instanceof ApiClientError)) return fallback;
  if (!err.details || Object.keys(err.details).length === 0) return err.message;
  const parts = Object.entries(err.details).flatMap(([field, msgs]) => {
    const label = FIELD_LABELS[field] ?? field;
    return msgs.map((m) => `${label} : ${m}`);
  });
  return parts.length > 0 ? `${err.message} (${parts.join(" • ")})` : err.message;
}

function parseDecimalInput(raw: string): number {
  return Number(raw.trim().replace(",", "."));
}

interface AdminNewProductClientProps {
  categories: CategorySummaryDTO[];
  existingProducts: ProductDTO[];
}

export function AdminNewProductClient({
  categories,
  existingProducts,
}: AdminNewProductClientProps) {
  const router = useRouter();
  const { notify } = useAdminToast();

  const flatCategoryOptions = useMemo(() => {
    const opts: Array<{ id: string; label: string }> = [];
    for (const gamme of categories) {
      if (gamme.children && gamme.children.length > 0) {
        for (const sub of gamme.children) {
          opts.push({ id: sub.id, label: `${gamme.name} — ${sub.name}` });
        }
      } else {
        opts.push({ id: gamme.id, label: gamme.name });
      }
    }
    return opts;
  }, [categories]);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState(flatCategoryOptions[0]?.id ?? "");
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

  const [uploadingImg, setUploadingImg] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availableComponents = useMemo(
    () => existingProducts.filter((p) => !p.isPack),
    [existingProducts]
  );

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setError(null);
    try {
      const uploaded = await uploadAdminImage(file);
      setImages((prev) => [...prev, { url: uploaded.url, altText: name || "Produit El Amine" }]);
      notify("Image téléversée et optimisée en WebP.");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Impossible de téléverser l'image."
      );
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  }

  function handleAddAttribute() {
    const items = newAttrValue
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    setAttributes((prev) => [
      ...prev,
      ...items.map((value) => ({ type: newAttrType, value })),
    ]);
    setNewAttrValue("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsedPrice = parseDecimalInput(price);
    if (!name.trim() || !sku.trim() || !categoryId || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setError("Veuillez renseigner le nom, le SKU, la catégorie et un prix valide.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const parsedCompareAt =
      compareAtPrice.trim() !== "" ? parseDecimalInput(compareAtPrice) : null;
    if (parsedCompareAt !== null && (Number.isNaN(parsedCompareAt) || parsedCompareAt <= 0)) {
      setError("L'ancien prix barré doit être un nombre valide supérieur à 0.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Include any pending comma-separated tags typed in the input even if "Ajouter" wasn't clicked
    const pendingAttrs = newAttrValue
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((value) => ({ type: newAttrType, value }));

    const payload: AdminProductPayload = {
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      categoryId,
      shortDescription: shortDescription.trim() || name.trim(),
      description: description.trim() || shortDescription.trim() || name.trim(),
      price: parsedPrice,
      compareAtPrice: parsedCompareAt,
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
            .map((v) => {
              const parsedOverride =
                v.priceOverride.trim() !== "" ? parseDecimalInput(v.priceOverride) : null;
              return {
                sku: v.sku.trim().toUpperCase(),
                label: v.label.trim(),
                color: v.color.trim() || null,
                colorHex: /^#[0-9a-fA-F]{6}$/.test(v.colorHex.trim())
                  ? v.colorHex.trim()
                  : null,
                size: v.size.trim() || null,
                priceOverride:
                  parsedOverride !== null && !Number.isNaN(parsedOverride)
                    ? parsedOverride
                    : null,
                stock: Math.max(0, Number.parseInt(v.stock || "0", 10) || 0),
                isActive: v.isActive,
              };
            }),
      attributes: [...attributes, ...pendingAttrs],
      packItems: isPack
        ? packItems.filter((pi) => pi.componentProductId && pi.quantity > 0)
        : [],
    };

    setSubmitting(true);
    try {
      await createAdminProduct(payload);
      notify(`« ${payload.name} » ajouté au catalogue.`);
      router.push("/admin/produits");
      router.refresh();
    } catch (err) {
      setError(formatApiError(err, "Erreur lors de la création du produit."));
      window.scrollTo({ top: 0, behavior: "smooth" });
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/admin/produits"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retour à la liste des produits</span>
          </Link>
          <h1 className="mt-2 font-serif text-4xl font-medium text-ink">
            Ajouter un produit
          </h1>
        </div>
      </div>

      {error ? (
        <div role="alert" className="border border-danger/35 bg-danger-bg p-4 text-xs text-danger">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Informations générales */}
        <section className="border border-hairline bg-surface p-6 space-y-4">
          <h2 className="font-serif text-2xl font-medium text-ink">
            Informations générales
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="np-name" className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Nom du produit *
              </label>
              <input
                id="np-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex. Vase Céramique Doré"
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-bronze focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="np-sku" className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Référence (SKU) *
              </label>
              <input
                id="np-sku"
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="ALM-DEC-020"
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm uppercase text-ink focus:border-bronze focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="np-cat" className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Catégorie *
              </label>
              <select
                id="np-cat"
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
              <label htmlFor="np-price" className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Prix (TND) *
              </label>
              <input
                id="np-price"
                type="number"
                step="0.001"
                min="0.001"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="np-oldprice" className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Ancien prix barré (optionnel)
              </label>
              <input
                id="np-oldprice"
                type="number"
                step="0.001"
                min="0"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="np-stock" className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Stock initial
              </label>
              <input
                id="np-stock"
                type="number"
                min="0"
                disabled={(!isPack && variants.length > 0) || (isPack && packStockMode === "DERIVED")}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm tabular-nums disabled:bg-cream disabled:text-ink-muted"
              />
            </div>

            <div>
              <label htmlFor="np-threshold" className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Seuil alerte stock faible
              </label>
              <input
                id="np-threshold"
                type="number"
                min="0"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="np-short" className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Accroche courte *
              </label>
              <input
                id="np-short"
                type="text"
                required
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="np-desc" className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Description complète *
              </label>
              <textarea
                id="np-desc"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-hairline bg-surface p-3.5 text-sm"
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
                <span>Publier sur la boutique</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-bronze"
                />
                <span>Coup de cœur (page d&apos;accueil)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={isPack}
                  onChange={(e) => setIsPack(e.target.checked)}
                  className="h-4 w-4 accent-bronze"
                />
                <span>Pack thématique (lot de produits)</span>
              </label>
            </div>
          </div>
        </section>

        {/* Section 2: Images */}
        <section className="border border-hairline bg-surface p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-medium text-ink">Images</h2>
              <p className="text-xs text-ink-muted">
                Converties et compressées automatiquement en WebP.
              </p>
            </div>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 border border-hairline bg-cream px-4 text-xs font-semibold text-ink hover:border-bronze">
              {uploadingImg ? (
                <Loader2 className="h-4 w-4 animate-spin text-bronze" />
              ) : (
                <Upload className="h-4 w-4 text-bronze" />
              )}
              <span>Téléverser une image</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleImageUpload}
                className="sr-only"
              />
            </label>
          </div>

          {images.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <div key={`${img.url}-${idx}`} className="border border-hairline bg-cream p-2">
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-subtle">
                    <Image src={img.url} alt={img.altText} fill sizes="160px" className="object-cover" />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-ink-muted">{idx === 0 ? "Principale" : `#${idx + 1}`}</span>
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Retirer l'image"
                      className="p-1 text-danger hover:bg-danger-bg cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        {/* Section 3: Variants or Pack Items */}
        <section className="border border-hairline bg-surface p-6 space-y-4">
          {isPack ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-2xl font-medium text-ink">
                  Composition du Pack
                </h2>
                <select
                  value={packStockMode}
                  onChange={(e) => setPackStockMode(e.target.value as PackStockMode)}
                  className="h-10 border border-hairline bg-surface px-3 text-xs"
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
                    className="h-11 flex-1 border border-hairline bg-surface px-3 text-xs"
                  >
                    <option value="">Sélectionner un produit...</option>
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
                          i === idx ? { ...row, quantity: Math.max(1, Number(e.target.value) || 1) } : row
                        )
                      )
                    }
                    className="h-11 w-20 border border-hairline px-2 text-center text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setPackItems((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Retirer"
                    className="inline-flex h-11 w-11 items-center justify-center border border-hairline text-danger hover:bg-danger-bg cursor-pointer"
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
                className="inline-flex min-h-11 items-center gap-2 border border-hairline bg-cream px-4 text-xs font-semibold text-ink hover:border-bronze cursor-pointer"
              >
                <Plus className="h-4 w-4 text-bronze" />
                <span>Ajouter un composant</span>
              </button>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-2xl font-medium text-ink">
                  Variantes (Couleur / Taille)
                </h2>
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
              {variants.map((v, idx) => (
                <div key={idx} className="grid gap-2 border border-hairline bg-cream/40 p-3 sm:grid-cols-6">
                  <input
                    type="text"
                    placeholder="Libellé (ex. Crème — M)"
                    value={v.label}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row))
                      )
                    }
                    className="h-10 sm:col-span-2 border border-hairline bg-surface px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="SKU"
                    value={v.sku}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, sku: e.target.value.toUpperCase() } : row
                        )
                      )
                    }
                    className="h-10 border border-hairline bg-surface px-2.5 text-xs uppercase"
                  />
                  <VariantColorPicker
                    value={v.colorHex}
                    colorName={v.color}
                    onChange={(hex, presetName) =>
                      setVariants((prev) =>
                        prev.map((row, i) =>
                          i === idx
                            ? {
                                ...row,
                                colorHex: hex,
                                color: presetName !== undefined ? presetName : row.color,
                                label: !row.label.trim() && presetName ? presetName : row.label,
                              }
                            : row
                        )
                      )
                    }
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Stock"
                    value={v.stock}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, stock: e.target.value } : row))
                      )
                    }
                    className="h-10 border border-hairline bg-surface px-2.5 text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Supprimer la variante"
                    className="inline-flex h-10 items-center justify-center border border-hairline bg-surface text-danger hover:bg-danger-bg cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </>
          )}
        </section>

        {/* Section 4: Tags / Attributes */}
        <section className="border border-hairline bg-surface p-6 space-y-4">
          <h2 className="font-serif text-2xl font-medium text-ink">
            Tags &amp; attributs de filtrage
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={newAttrType}
              onChange={(e) => setNewAttrType(e.target.value as AttributeType)}
              className="h-11 border border-hairline bg-surface px-3 text-xs"
            >
              {(Object.keys(ATTRIBUTE_TYPE_LABELS) as AttributeType[]).map((t) => (
                <option key={t} value={t}>
                  {ATTRIBUTE_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Ex. Doré, Céramique, 0-3 ans, Mariage..."
              value={newAttrValue}
              onChange={(e) => setNewAttrValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddAttribute();
                }
              }}
              className="h-11 flex-1 min-w-[200px] border border-hairline bg-surface px-3.5 text-xs"
            />
            <button
              type="button"
              onClick={handleAddAttribute}
              className="min-h-11 border border-ink bg-ink px-5 text-xs font-semibold text-cream cursor-pointer"
            >
              Ajouter
            </button>
          </div>
          {attributes.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {attributes.map((a, idx) => (
                <span
                  key={`${a.type}-${a.value}-${idx}`}
                  className="inline-flex items-center gap-2 border border-hairline bg-cream px-3 py-1.5 text-xs"
                >
                  <strong className="text-bronze">{ATTRIBUTE_TYPE_LABELS[a.type]}:</strong>
                  <span>{a.value}</span>
                  <button
                    type="button"
                    onClick={() => setAttributes((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={`Retirer ${a.value}`}
                    className="text-ink-muted hover:text-danger cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </section>

        <div className="flex flex-wrap justify-end gap-3">
          <Link
            href="/admin/produits"
            className="inline-flex min-h-12 items-center border border-hairline bg-surface px-6 text-xs font-semibold text-ink hover:border-bronze"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="btn-gold-primary inline-flex min-h-12 items-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.1em] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? "Création en cours..." : "Créer le produit"}
          </button>
        </div>
      </form>
    </div>
  );
}
