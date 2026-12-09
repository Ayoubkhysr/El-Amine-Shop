"use client";

import { useState } from "react";
import { Plus, Save, Sparkles, Trash2 } from "lucide-react";
import type { PublicSiteSettingsDTO } from "@alamine/shared";
import { updateAdminSettings } from "@/lib/services/admin.service";
import { useAdminToast } from "./AdminToast";

interface AdminHeaderCmsManagerProps {
  initialSettings: PublicSiteSettingsDTO;
}

export function AdminHeaderCmsManager({
  initialSettings,
}: AdminHeaderCmsManagerProps) {
  const { notify } = useAdminToast();
  const [enabled, setEnabled] = useState(initialSettings.announcementBarEnabled);
  const [messages, setMessages] = useState<string[]>(() =>
    initialSettings.announcementBarText
      .split("|")
      .map((m) => m.trim())
      .filter(Boolean)
  );
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = messages.map((m) => m.trim()).filter(Boolean);
    setSaving(true);
    try {
      await updateAdminSettings({
        announcementBarEnabled: enabled,
        announcementBarText: cleaned.join(" | "),
      });
      setMessages(cleaned);
      notify("Barre d'annonces de l'en-tête enregistrée.");
    } catch {
      notify("Enregistrement impossible.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
          Contenu CMS
        </span>
        <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
          En-tête &amp; barre d&apos;annonces
        </h1>
      </div>

      {/* Live Preview */}
      <div className="border border-hairline bg-surface p-4 space-y-2">
        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
          Aperçu en direct
        </span>
        {enabled && messages.filter((m) => m.trim()).length > 0 ? (
          <div className="flex flex-wrap items-center justify-center gap-6 bg-ink px-4 py-2.5 text-xs font-medium text-cream">
            {messages
              .filter((m) => m.trim())
              .map((msg, idx) => (
                <span key={idx} className="inline-flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  <span>{msg}</span>
                </span>
              ))}
          </div>
        ) : (
          <div className="bg-cream p-3 text-center text-xs text-ink-muted">
            Barre d&apos;annonces désactivée.
          </div>
        )}
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-5 border border-hairline bg-surface p-6"
      >
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-4.5 w-4.5 accent-bronze"
          />
          <span>Afficher la barre d&apos;annonces en haut de la boutique</span>
        </label>

        <div className="space-y-3">
          <span className="block text-xs font-semibold uppercase tracking-[0.1em] text-bronze">
            Messages défilants
          </span>
          {messages.map((msg, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                value={msg}
                onChange={(e) =>
                  setMessages((prev) =>
                    prev.map((m, i) => (i === idx ? e.target.value : m))
                  )
                }
                placeholder="Ex. Livraison offerte dès 150 TND d'achat"
                className="h-11 flex-1 border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-bronze focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setMessages((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="Supprimer ce message"
                className="inline-flex h-11 w-11 items-center justify-center border border-hairline text-danger hover:bg-danger-bg cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={() => setMessages((prev) => [...prev, ""])}
            className="inline-flex min-h-10 items-center gap-2 border border-hairline bg-cream px-4 text-xs font-semibold text-ink hover:border-bronze cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-bronze" />
            <span>Ajouter un message</span>
          </button>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-gold-primary inline-flex min-h-11 items-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "Enregistrement..." : "Enregistrer l'en-tête"}</span>
        </button>
      </form>
    </div>
  );
}
