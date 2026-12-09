"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Edit3, Plus, Save, Trash2 } from "lucide-react";
import type { BannerDTO, PromoBannerConfig } from "@alamine/shared";
import {
  createAdminBanner,
  deleteAdminBanner,
  getAdminBanners,
  reorderAdminBanners,
  updateAdminBanner,
  updateAdminSettings,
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

interface AdminBannersManagerProps {
  initialBanners: BannerDTO[];
  initialPromoBanner: PromoBannerConfig;
}

export function AdminBannersManager({
  initialBanners,
  initialPromoBanner,
}: AdminBannersManagerProps) {
  const { notify } = useAdminToast();
  const [banners, setBanners] = useState<BannerDTO[]>(initialBanners);
  const [promo, setPromo] = useState<PromoBannerConfig>(initialPromoBanner);
  const [savingPromo, setSavingPromo] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BannerDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BannerDTO | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);

  async function reload() {
    setBanners(await getAdminBanners());
  }

  function openNew() {
    setEditing(null);
    setTitle("");
    setSubtitle("");
    setCtaLabel("Découvrir nos gammes");
    setCtaUrl("/gammes");
    setImageUrl(null);
    setIsActive(true);
    setError(null);
    setOpen(true);
  }

  function openEdit(b: BannerDTO) {
    setEditing(b);
    setTitle(b.title);
    setSubtitle(b.subtitle ?? "");
    setCtaLabel(b.ctaLabel ?? "");
    setCtaUrl(b.ctaUrl ?? "");
    setImageUrl(b.imageUrl);
    setIsActive(b.isActive);
    setError(null);
    setOpen(true);
  }

  async function moveBanner(index: number, direction: -1 | 1) {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= banners.length) return;
    const reordered = [...banners];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIdx, 0, moved);
    setBanners(reordered);
    await reorderAdminBanners(reordered.map((b) => b.id));
    notify("Ordre du slider mis à jour.");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!imageUrl) {
      setError("Veuillez téléverser une image pour la bannière.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        ctaLabel: ctaLabel.trim() || null,
        ctaUrl: ctaUrl.trim() || null,
        imageUrl,
        sortOrder: editing ? editing.sortOrder : banners.length + 1,
        isActive,
      };
      if (editing) {
        await updateAdminBanner(editing.id, payload);
        notify("Bannière mise à jour.");
      } else {
        await createAdminBanner(payload);
        notify("Nouvelle bannière ajoutée au slider.");
      }
      setOpen(false);
      await reload();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePromo(e: React.FormEvent) {
    e.preventDefault();
    setSavingPromo(true);
    try {
      await updateAdminSettings({
        promoBannerConfig: {
          title: promo.title.trim(),
          subtitle: promo.subtitle.trim(),
          ctaLabel: promo.ctaLabel.trim(),
          ctaUrl: promo.ctaUrl.trim() || "/produits?promo=true",
          imageUrl: promo.imageUrl.trim() || "/boutique-still-life.webp",
          enabled: promo.enabled,
        },
      });
      notify("Bannière promotionnelle enregistrée.");
    } catch {
      notify("Impossible d'enregistrer la bannière promotionnelle.", "error");
    } finally {
      setSavingPromo(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminBanner(deleteTarget.id);
      notify("Bannière supprimée.");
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
            Contenu CMS
          </span>
          <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
            Bannières / Slider d&apos;accueil
          </h1>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="btn-gold-primary inline-flex min-h-11 items-center gap-2 px-5 text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nouvelle diapositive</span>
        </button>
      </div>

      <div className="space-y-4">
        {banners.map((b, idx) => (
          <article
            key={b.id}
            className="flex flex-col gap-4 border border-hairline bg-surface p-4 sm:flex-row sm:items-center"
          >
            <div className="relative h-28 w-full sm:w-48 shrink-0 overflow-hidden bg-subtle border border-hairline">
              <Image src={b.imageUrl} alt={b.title} fill sizes="200px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-bronze">#{idx + 1}</span>
                <Badge variant={b.isActive ? "success" : "outline"}>
                  {b.isActive ? "Active" : "Masquée"}
                </Badge>
              </div>
              <h2 className="font-serif text-2xl font-medium text-ink">{b.title}</h2>
              {b.subtitle ? <p className="text-xs text-ink-body">{b.subtitle}</p> : null}
              {b.ctaLabel ? (
                <p className="text-xs text-ink-muted">
                  Bouton : <strong>{b.ctaLabel}</strong> → {b.ctaUrl}
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => void moveBanner(idx, -1)}
                aria-label="Monter la diapositive"
                className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink hover:border-bronze disabled:opacity-35 cursor-pointer"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={idx === banners.length - 1}
                onClick={() => void moveBanner(idx, 1)}
                aria-label="Descendre la diapositive"
                className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink hover:border-bronze disabled:opacity-35 cursor-pointer"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openEdit(b)}
                aria-label={`Modifier ${b.title}`}
                className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink hover:border-bronze cursor-pointer"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(b)}
                aria-label={`Supprimer ${b.title}`}
                className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-danger hover:bg-danger-bg cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Secondary Promo / CTA Banner (Home bottom section) */}
      <form
        onSubmit={handleSavePromo}
        className="max-w-3xl space-y-5 border border-hairline bg-surface p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-bronze">
              Section d&apos;accueil
            </span>
            <h2 className="mt-0.5 font-serif text-2xl font-medium text-ink">
              Bannière promotionnelle / CTA
            </h2>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={promo.enabled}
              onChange={(e) => setPromo({ ...promo, enabled: e.target.checked })}
              className="h-4 w-4 accent-bronze"
            />
            <span>Afficher sur la page d&apos;accueil</span>
          </label>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase">Titre *</label>
          <input
            type="text"
            required
            value={promo.title}
            onChange={(e) => setPromo({ ...promo, title: e.target.value })}
            placeholder="Ex. Le plaisir d'offrir."
            className="h-11 w-full border border-hairline px-3.5 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase">Texte descriptif</label>
          <textarea
            rows={2}
            value={promo.subtitle}
            onChange={(e) => setPromo({ ...promo, subtitle: e.target.value })}
            className="w-full border border-hairline p-3 text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase">Texte du bouton</label>
            <input
              type="text"
              value={promo.ctaLabel}
              onChange={(e) => setPromo({ ...promo, ctaLabel: e.target.value })}
              placeholder="Découvrir nos offres"
              className="h-11 w-full border border-hairline px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase">Lien (URL)</label>
            <input
              type="text"
              value={promo.ctaUrl}
              onChange={(e) => setPromo({ ...promo, ctaUrl: e.target.value })}
              placeholder="/produits?promo=true"
              className="h-11 w-full border border-hairline px-3.5 text-sm"
            />
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase">Image de fond</span>
          <ImageUploader
            value={promo.imageUrl || null}
            onChange={(url) => setPromo({ ...promo, imageUrl: url ?? "" })}
          />
        </div>

        <button
          type="submit"
          disabled={savingPromo}
          className="btn-gold-primary inline-flex min-h-11 items-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{savingPromo ? "Enregistrement..." : "Enregistrer la bannière promo"}</span>
        </button>
      </form>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-none max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-3xl">
              {editing ? "Modifier la diapositive" : "Nouvelle diapositive"}
            </DialogTitle>
            <DialogDescription>
              Personnalisez le titre, le bouton d&apos;action et le visuel du slider principal.
            </DialogDescription>
          </DialogHeader>
          {error ? (
            <div role="alert" className="mb-4 border border-danger/35 bg-danger-bg p-3 text-xs text-danger">
              {error}
            </div>
          ) : null}
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Titre *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-11 w-full border border-hairline px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Sous-titre</label>
              <textarea
                rows={2}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full border border-hairline p-3 text-sm"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Texte bouton</label>
                <input
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  className="h-11 w-full border border-hairline px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Lien (URL)</label>
                <input
                  type="text"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  placeholder="/gammes/packs"
                  className="h-11 w-full border border-hairline px-3 text-sm"
                />
              </div>
            </div>
            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase">Visuel WebP *</span>
              <ImageUploader value={imageUrl} onChange={setImageUrl} />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-bronze"
              />
              <span>Afficher dans le slider</span>
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-none">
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
        onOpenChange={(openState) => (!openState ? setDeleteTarget(null) : undefined)}
        title="Supprimer cette bannière ?"
        description={deleteTarget ? `Retirer « ${deleteTarget.title} » du slider ?` : ""}
        isLoading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
