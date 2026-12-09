"use client";

import { useState } from "react";
import { Edit3, Plus, Trash2 } from "lucide-react";
import type { AdminPromoCodeDTO, DiscountType } from "@alamine/shared";
import {
  createAdminPromoCode,
  deleteAdminPromoCode,
  getAdminPromoCodes,
  updateAdminPromoCode,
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

interface AdminPromoCodesManagerProps {
  initialPromos: AdminPromoCodeDTO[];
  currency: string;
  locale: string;
}

export function AdminPromoCodesManager({
  initialPromos,
  currency,
  locale,
}: AdminPromoCodesManagerProps) {
  const { notify } = useAdminToast();
  const [promos, setPromos] = useState<AdminPromoCodeDTO[]>(initialPromos);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPromoCodeDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminPromoCodeDTO | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderAmount, setMinOrderAmount] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);

  async function reload() {
    setPromos(await getAdminPromoCodes());
  }

  function openNew() {
    setEditing(null);
    setCode("");
    setDescription("");
    setDiscountType("PERCENTAGE");
    setDiscountValue("10");
    setMinOrderAmount("");
    setMaxUses("");
    setExpiresAt("");
    setIsActive(true);
    setError(null);
    setDialogOpen(true);
  }

  function openEdit(p: AdminPromoCodeDTO) {
    setEditing(p);
    setCode(p.code);
    setDescription(p.description ?? "");
    setDiscountType(p.discountType);
    setDiscountValue(String(p.discountValue));
    setMinOrderAmount(p.minOrderAmount !== null ? String(p.minOrderAmount) : "");
    setMaxUses(p.maxUses !== null ? String(p.maxUses) : "");
    setExpiresAt(p.expiresAt ? p.expiresAt.slice(0, 10) : "");
    setIsActive(p.isActive);
    setError(null);
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        description: description.trim() || null,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: minOrderAmount !== "" ? Number(minOrderAmount) : null,
        maxUses: maxUses !== "" ? Number.parseInt(maxUses, 10) : null,
        expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59`).toISOString() : null,
        isActive,
      };
      if (editing) {
        await updateAdminPromoCode(editing.id, payload);
        notify(`Code « ${payload.code} » mis à jour.`);
      } else {
        await createAdminPromoCode(payload);
        notify(`Code « ${payload.code} » créé.`);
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
      await deleteAdminPromoCode(deleteTarget.id);
      notify(`Code « ${deleteTarget.code} » supprimé.`);
      setDeleteTarget(null);
      await reload();
    } catch {
      notify("Suppression impossible.", "error");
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
            Codes promo
          </h1>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="btn-gold-primary inline-flex min-h-11 items-center gap-2 px-5 text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nouveau code promo</span>
        </button>
      </div>

      <div className="border border-hairline bg-surface overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-hairline bg-cream text-xs uppercase tracking-[0.08em] text-ink-muted">
            <tr>
              <th className="px-4 py-3.5 text-start font-semibold">Code</th>
              <th className="px-4 py-3.5 text-start font-semibold">Remise</th>
              <th className="px-4 py-3.5 text-center font-semibold">Utilisations</th>
              <th className="px-4 py-3.5 text-start font-semibold">Expiration</th>
              <th className="px-4 py-3.5 text-center font-semibold">Statut</th>
              <th className="px-4 py-3.5 text-end font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {promos.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-ink-muted">
                  Aucun code promo configuré.
                </td>
              </tr>
            ) : (
              promos.map((p) => (
                <tr key={p.id} className="hover:bg-cream/35">
                  <td className="px-4 py-3.5">
                    <strong className="font-mono text-sm font-bold text-ink">{p.code}</strong>
                    {p.description ? (
                      <p className="text-xs text-ink-muted">{p.description}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    <strong className="text-sm text-bronze tabular-nums">
                      {p.discountType === "PERCENTAGE"
                        ? `-${p.discountValue}%`
                        : `-${formatPrice(p.discountValue, currency, locale)}`}
                    </strong>
                    {p.minOrderAmount ? (
                      <span className="block text-ink-muted">
                        Dès {formatPrice(p.minOrderAmount, currency, locale)}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3.5 text-center text-xs tabular-nums">
                    {p.usedCount} / {p.maxUses ?? "∞"}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-body">
                    {p.expiresAt ? formatDate(p.expiresAt, locale) : "Sans limite"}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <Badge variant={p.isActive ? "success" : "outline"}>
                      {p.isActive ? "Actif" : "Inactif"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-end">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label={`Modifier ${p.code}`}
                        className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink hover:border-bronze cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        aria-label={`Supprimer ${p.code}`}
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
              {editing ? "Modifier le code promo" : "Nouveau code promo"}
            </DialogTitle>
            <DialogDescription>
              Définissez la remise, la date d&apos;expiration et la limite d&apos;utilisation.
            </DialogDescription>
          </DialogHeader>
          {error ? (
            <div role="alert" className="mb-4 border border-danger/35 bg-danger-bg p-3 text-xs text-danger">
              {error}
            </div>
          ) : null}
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Code *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="EX. ETE15"
                  className="h-11 w-full border border-hairline px-3 text-sm uppercase"
                />
              </div>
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
                <label className="mb-1 block text-xs font-semibold uppercase">
                  Montant min. ({currency})
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                  className="h-11 w-full border border-hairline px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">
                  Limite d&apos;utilisations
                </label>
                <input
                  type="number"
                  min="1"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  placeholder="Illimité"
                  className="h-11 w-full border border-hairline px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">
                  Date d&apos;expiration
                </label>
                <input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="h-11 w-full border border-hairline px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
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
              <span>Code promo actif</span>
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
        title="Supprimer ce code promo ?"
        description={
          deleteTarget ? `Le code « ${deleteTarget.code} » ne pourra plus être utilisé.` : ""
        }
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
