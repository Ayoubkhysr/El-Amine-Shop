"use client";

import { useState } from "react";
import Image from "next/image";
import { Edit3, FolderPlus, Plus, Trash2 } from "lucide-react";
import type { CategorySummaryDTO } from "@alamine/shared";
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  updateAdminCategory,
} from "@/lib/services/admin.service";
import { ApiClientError } from "@/lib/api-client";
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
import { ImageUploader } from "./ImageUploader";
import { useAdminToast } from "./AdminToast";

interface AdminCategoriesManagerProps {
  initialCategories: CategorySummaryDTO[];
}

export function AdminCategoriesManager({
  initialCategories,
}: AdminCategoriesManagerProps) {
  const { notify } = useAdminToast();
  const [tree, setTree] = useState<CategorySummaryDTO[]>(initialCategories);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategorySummaryDTO | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentId, setParentId] = useState<string>("");
  const [sortOrder, setSortOrder] = useState("0");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CategorySummaryDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function refreshTree() {
    const fresh = await getAdminCategories();
    setTree(fresh);
  }

  function openCreateDialog(defaultParentId: string = "") {
    setEditing(null);
    setName("");
    setDescription("");
    setParentId(defaultParentId);
    setSortOrder("0");
    setImageUrl(null);
    setIsActive(true);
    setFormError(null);
    setDialogOpen(true);
  }

  function openEditDialog(cat: CategorySummaryDTO) {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description ?? "");
    setParentId(cat.parentId ?? "");
    setSortOrder(String(cat.sortOrder));
    setImageUrl(cat.imageUrl);
    setIsActive(cat.isActive);
    setFormError(null);
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setFormError("Le nom de la catégorie est requis.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        parentId: parentId || null,
        sortOrder: Number.parseInt(sortOrder || "0", 10) || 0,
        imageUrl,
        isActive,
      };
      if (editing) {
        await updateAdminCategory(editing.id, payload);
        notify(`« ${name.trim()} » mise à jour.`);
      } else {
        await createAdminCategory(payload);
        notify(`« ${name.trim()} » créée.`);
      }
      setDialogOpen(false);
      await refreshTree();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : "Erreur d'enregistrement."
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminCategory(deleteTarget.id);
      notify(`« ${deleteTarget.name} » supprimée.`);
      setDeleteTarget(null);
      await refreshTree();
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
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
            Hiérarchie
          </span>
          <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
            Gammes &amp; Sous-catégories
          </h1>
        </div>

        <button
          type="button"
          onClick={() => openCreateDialog("")}
          className="btn-gold-primary inline-flex min-h-11 items-center gap-2.5 px-5 text-xs font-semibold uppercase tracking-[0.1em] self-start sm:self-auto cursor-pointer"
        >
          <FolderPlus className="h-4 w-4" aria-hidden="true" />
          <span>Nouvelle gamme</span>
        </button>
      </div>

      {/* Hierarchical Gammes Cards */}
      <div className="space-y-5">
        {tree.map((gamme) => (
          <section key={gamme.id} className="border border-hairline bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline bg-cream px-5 py-4">
              <div className="flex items-center gap-3.5">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden border border-hairline bg-subtle">
                  {gamme.imageUrl ? (
                    <Image
                      src={gamme.imageUrl}
                      alt={gamme.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif text-2xl font-medium text-ink">
                      {gamme.name}
                    </h2>
                    <Badge variant={gamme.isActive ? "success" : "outline"}>
                      {gamme.isActive ? "Active" : "Masquée"}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    /{gamme.slug} • {gamme.productCount} article(s) • Ordre :{" "}
                    {gamme.sortOrder}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openCreateDialog(gamme.id)}
                  className="inline-flex min-h-9 items-center gap-1.5 border border-hairline bg-surface px-3 text-xs font-semibold text-ink hover:border-bronze cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-bronze" />
                  <span>Sous-catégorie</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditDialog(gamme)}
                  aria-label={`Modifier ${gamme.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center border border-hairline bg-surface text-ink hover:border-bronze cursor-pointer"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(gamme)}
                  aria-label={`Supprimer ${gamme.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center border border-hairline bg-surface text-danger hover:bg-danger-bg cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {gamme.children && gamme.children.length > 0 ? (
              <ul className="divide-y divide-hairline">
                {gamme.children.map((sub) => (
                  <li
                    key={sub.id}
                    className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-cream/35"
                  >
                    <div className="ps-4 border-s-2 border-gold-deep/60">
                      <p className="text-sm font-medium text-ink">{sub.name}</p>
                      <p className="text-xs text-ink-muted">
                        /{sub.slug} • {sub.productCount} article(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={sub.isActive ? "cream" : "outline"}>
                        {sub.isActive ? "Active" : "Masquée"}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => openEditDialog(sub)}
                        aria-label={`Modifier ${sub.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink hover:border-bronze cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(sub)}
                        aria-label={`Supprimer ${sub.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-danger hover:bg-danger-bg cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-4 text-xs text-ink-muted">
                Aucune sous-catégorie dans cette gamme.
              </p>
            )}
          </section>
        ))}
      </div>

      {/* Create / Edit Category Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="rounded-none max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-3xl">
              {editing
                ? "Modifier la catégorie"
                : parentId
                  ? "Nouvelle sous-catégorie"
                  : "Nouvelle gamme"}
            </DialogTitle>
            <DialogDescription>
              Organisez vos gammes principales et leurs sous-catégories.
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

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Nom *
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
                Gamme parente (laisser vide pour une gamme principale)
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="h-11 w-full border border-hairline bg-surface px-3 text-sm text-ink focus:border-bronze focus:outline-none"
              >
                <option value="">Aucune (Gamme principale)</option>
                {tree
                  .filter((g) => !editing || g.id !== editing.id)
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-hairline bg-surface p-3 text-sm text-ink focus:border-bronze focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                  Ordre d&apos;affichage
                </label>
                <input
                  type="number"
                  min="0"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="h-11 w-full border border-hairline bg-surface px-3 text-sm tabular-nums"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-bronze"
                  />
                  <span>Visible sur la boutique</span>
                </label>
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                Image (recommandé pour les gammes)
              </span>
              <ImageUploader value={imageUrl} onChange={setImageUrl} />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setDialogOpen(false)}
                className="rounded-none"
              >
                Annuler
              </Button>
              <Button type="submit" variant="primary" disabled={saving} className="rounded-none">
                {saving ? "Enregistrement..." : editing ? "Enregistrer" : "Créer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => (!open ? setDeleteTarget(null) : undefined)}
        title="Supprimer cette catégorie ?"
        description={
          deleteTarget
            ? `Voulez-vous supprimer « ${deleteTarget.name} » ? Elle ne doit contenir aucun produit ni sous-catégorie.`
            : ""
        }
        isLoading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
