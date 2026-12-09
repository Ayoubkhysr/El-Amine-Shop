"use client";

import { useState } from "react";
import { Eye, EyeOff, Plus, Star, Trash2 } from "lucide-react";
import type { ProductDTO, ReviewDTO } from "@alamine/shared";
import {
  createAdminReview,
  deleteAdminReview,
  getAdminReviews,
  updateAdminReview,
} from "@/lib/services/admin.service";
import { formatDate } from "@/lib/format";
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

interface AdminReviewsManagerProps {
  initialReviews: ReviewDTO[];
  products: ProductDTO[];
  locale: string;
}

export function AdminReviewsManager({
  initialReviews,
  products,
  locale,
}: AdminReviewsManagerProps) {
  const { notify } = useAdminToast();
  const [reviews, setReviews] = useState<ReviewDTO[]>(initialReviews);
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ReviewDTO | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [authorName, setAuthorName] = useState("");
  const [authorLocation, setAuthorLocation] = useState("");
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [productId, setProductId] = useState("");

  async function reload() {
    setReviews(await getAdminReviews());
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await createAdminReview({
        authorName: authorName.trim(),
        authorLocation: authorLocation.trim() || null,
        rating: Number.parseInt(rating, 10) || 5,
        comment: comment.trim(),
        productId: productId || null,
        isVisible: true,
      });
      notify("Avis client publié sur le site.");
      setOpen(false);
      setAuthorName("");
      setAuthorLocation("");
      setRating("5");
      setComment("");
      setProductId("");
      await reload();
    } catch {
      notify("Impossible d'ajouter l'avis.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisible(review: ReviewDTO) {
    await updateAdminReview(review.id, { isVisible: !review.isVisible });
    notify(review.isVisible ? "Avis masqué de la vitrine." : "Avis affiché sur la vitrine.");
    await reload();
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminReview(deleteTarget.id);
      notify("Avis supprimé.");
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
            Témoignages
          </span>
          <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
            Avis clients
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-gold-primary inline-flex min-h-11 items-center gap-2 px-5 text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Ajouter un avis</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reviews.map((rev) => (
          <article key={rev.id} className="border border-hairline bg-surface p-5 flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1 text-gold-deep">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="h-4 w-4"
                      fill={i < rev.rating ? "currentColor" : "none"}
                    />
                  ))}
                </div>
                <p className="mt-2 font-semibold text-sm text-ink">
                  {rev.authorName}
                  {rev.authorLocation ? ` — ${rev.authorLocation}` : ""}
                </p>
                {rev.productName ? (
                  <p className="text-xs text-bronze">{rev.productName}</p>
                ) : null}
              </div>
              <Badge variant={rev.isVisible ? "success" : "outline"}>
                {rev.isVisible ? "Visible" : "Masqué"}
              </Badge>
            </div>

            <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-body">
              « {rev.comment} »
            </p>

            <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3 text-xs text-ink-muted">
              <span>{formatDate(rev.createdAt, locale)}</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => void toggleVisible(rev)}
                  aria-label={rev.isVisible ? "Masquer l'avis" : "Afficher l'avis"}
                  className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink hover:border-bronze cursor-pointer"
                >
                  {rev.isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(rev)}
                  aria-label={`Supprimer l'avis de ${rev.authorName}`}
                  className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-danger hover:bg-danger-bg cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-none max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-3xl">Ajouter un avis client</DialogTitle>
            <DialogDescription>
              L&apos;avis sera affiché dans le carrousel d&apos;accueil et sur la fiche produit associée.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Auteur *</label>
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Ex. Meriem S."
                  className="h-11 w-full border border-hairline px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Ville</label>
                <input
                  type="text"
                  value={authorLocation}
                  onChange={(e) => setAuthorLocation(e.target.value)}
                  placeholder="Ex. Tunis"
                  className="h-11 w-full border border-hairline px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Note</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="h-11 w-full border border-hairline bg-surface px-3 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} étoile{n > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">
                  Produit associé (optionnel)
                </label>
                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="h-11 w-full border border-hairline bg-surface px-3 text-sm"
                >
                  <option value="">Avis général boutique</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Commentaire *</label>
              <textarea
                rows={4}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full border border-hairline p-3 text-sm"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-none">
                Annuler
              </Button>
              <Button type="submit" variant="primary" disabled={saving} className="rounded-none">
                {saving ? "Publication..." : "Publier l'avis"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(openState) => (!openState ? setDeleteTarget(null) : undefined)}
        title="Supprimer cet avis ?"
        description={
          deleteTarget ? `Supprimer définitivement l'avis de ${deleteTarget.authorName} ?` : ""
        }
        isLoading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
