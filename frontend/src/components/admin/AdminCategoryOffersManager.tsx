"use client";

import { useMemo, useState } from "react";
import { Edit3, Plus, Trash2 } from "lucide-react";
import type {
  AdminCategoryOfferDTO,
  CategorySummaryDTO,
  DiscountType,
} from "@alamine/shared";
import {
  createAdminCategoryOffer,
  deleteAdminCategoryOffer,
  getAdminCategoryOffers,
  updateAdminCategoryOffer,
} from "@/lib/services/admin.service";
import { ApiClientError } from "@/lib/api-client";
import { formatDate, formatPrice } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";
import { useAdminToast } from "./AdminToast";

interface AdminCategoryOffersManagerProps {
  initialOffers: AdminCategoryOfferDTO[];
  categories: CategorySummaryDTO[];
  currency: string;
  locale: string;
}

export function AdminCategoryOffersManager({
  initialOffers,
  categories,
  currency,
  locale,
}: AdminCategoryOffersManagerProps) {
  const { notify } = useAdminToast();
  const [offers, setOffers] = useState<AdminCategoryOfferDTO[]>(initialOffers);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategoryOfferDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategoryOfferDTO | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const flatCategories = useMemo(() => {
    const list: Array<{ id: string; label: string }> = [];
    for (const g of categories) {
      list.push({ id: g.id, label: `Gamme : ${g.name}` });
      for (const sub of g.children ?? []) {
        list.push({ id: sub.id, label: `  ↳ ${g.name} / ${sub.name}` });
      }
    }
    return list;
  }, [categories]);

  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState(flatCategories[0]?.id ?? "");
  const [discountType, setDiscountType] = useState<DiscountType>("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("15");
  const [startsAt, setStartsAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);

  async function reload() {
    setOffers(await getAdminCategoryOffers());
  }

  function openNew() {
    const today = new Date().toISOString().slice(0, 10);
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    setEditing(null);
    setTitle("");
    setCategoryId(flatCategories[0]?.id ?? "");
    setDiscountType("PERCENTAGE");
    setDiscountValue("15");
    setStartsAt(today);
    setExpiresAt(nextMonth);
    setIsActive(true);
    setError(null);
    setDialogOpen(true);
  }

  function openEdit(o: AdminCategoryOfferDTO) {
    setEditing(o);
    setTitle(o.title);
    setCategoryId(o.categoryId);
    setDiscountType(o.discountType);
    setDiscountValue(String(o.discountValue));
    setStartsAt(o.startsAt.slice(0, 10));
    setExpiresAt(o.expiresAt.slice(0, 10));
    setIsActive(o.isActive);
    setError(null);
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: title.trim(),
        categoryId,
        discountType,
        discountValue: Number(discountValue),
        startsAt: new Date(`${startsAt}T00:00:00`).toISOString(),
        expiresAt: new Date(`${expiresAt}T23:59:59`).toISOString(),
        isActive,
      };
      if (editing) {
        await updateAdminCategoryOffer(editing.id, payload);
        notify("Offre mise à jour.");
      } else {
        await createAdminCategoryOffer(payload);
        notify("Nouvelle offre créée et appliquée sur la boutique.");
      }
      setDialogOpen(false);
      await reload();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminCategoryOffer(deleteTarget.id);
      notify("Offre supprimée.");
      setDeleteTarget(null);
      await reload();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
            Promotions
          </span>
          <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
            Offres &amp; réductions par catégorie
          </h1>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="btn-gold-primary inline-flex min-h-11 items-center gap-2 px-5 text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nouvelle offre</span>
        </button>
      </div>

      <div className="border border-hairline bg-surface overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-hairline bg-cream text-xs uppercase tracking-[0.08em] text-ink-muted">
            <tr>
              <th className="px-4 py-3.5 text-start font-semibold">Offre</th>
              <th className="px-4 py-3.5 text-start font-semibold">Catégorie ciblée</th>
              <th className="px-4 py-3.5 text-start font-semibold">Réduction</th>
              <th className="px-4 py-3.5 text-start font-semibold">Période</th>
              <th className="px-4 py-3.5 text-center font-semibold">Statut</th>
              <th className="px-4 py-3.5 text-end font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {offers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-ink-muted">
                  Aucune offre par catégorie active.
                </td>
              </tr>
            ) : (
              offers.map((o) => (
                <tr key={o.id} className="hover:bg-cream/35">
                  <td className="px-4 py-3.5 font-medium text-ink">{o.title}</td>
                  <td className="px-4 py-3.5 text-xs text-ink-body">{o.categoryName}</td>
                  <td className="px-4 py-3.5 font-semibold text-bronze tabular-nums">
                    {o.discountType === "PERCENTAGE"
                      ? `-${o.discountValue}%`
                      : `-${formatPrice(o.discountValue, currency, locale)}`}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-muted">
                    {formatDate(o.startsAt, locale)} → {formatDate(o.expiresAt, locale)}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <Badge variant={o.isActive ? "success" : "outline"}>
                      {o.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-end">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(o)}
                        aria-label={`Modifier ${o.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink hover:border-bronze cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(o)}
                        aria-label={`Supprimer ${o.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-danger hover:bg-danger-bg cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="rounded-none max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-3xl">
              {editing ? "Modifier l'offre" : "Nouvelle offre par catégorie"}
            </DialogTitle>
            <DialogDescription>
              La réduction s&apos;applique automatiquement sur la vitrine et le calcul serveur pendant la période choisie.
            </DialogDescription>
          </DialogHeader>
          {error ? (
            <div role="alert" className="mb-4 border border-danger/35 bg-danger-bg p-3 text-xs text-danger">
              {error}
            </div>
          ) : null}
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Titre de l&apos;offre *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. -15% sur la gamme Décoration & Maison"
                className="h-11 w-full border border-hairline px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Gamme ou sous-catégorie *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3 text-sm"
              >
                {flatCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Type</label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                  className="h-11 w-full border border-hairline bg-surface px-3 text-sm"
                >
                  <option value="PERCENTAGE">Pourcentage (%)</option>
                  <option value="FIXED">Montant fixe ({currency})</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Valeur *</label>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  required
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="h-11 w-full border border-hairline px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Date début *</label>
                <input
                  type="date"
                  required
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="h-11 w-full border border-hairline px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Date fin *</label>
                <input
                  type="date"
                  required
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="h-11 w-full border border-hairline px-3 text-sm"
                />
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-bronze"
              />
              <span>Offre active</span>
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="rounded-none">
                Annuler
              </Button>
              <Button type="submit" variant="primary" disabled={saving} className="rounded-none">
                {saving ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => (!open ? setDeleteTarget(null) : undefined)}
        title="Supprimer cette offre ?"
        description={deleteTarget ? `Supprimer l'offre « ${deleteTarget.title} » ?` : ""}
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
