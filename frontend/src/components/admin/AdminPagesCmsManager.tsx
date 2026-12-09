"use client";

import { useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { AboutConfig, PublicSiteSettingsDTO, StaticPageDTO } from "@alamine/shared";
import {
  saveAdminStaticPage,
  updateAdminSettings,
} from "@/lib/services/admin.service";
import { ImageUploader } from "./ImageUploader";
import { useAdminToast } from "./AdminToast";
import { cn } from "@/lib/utils";

interface AdminPagesCmsManagerProps {
  initialPages: StaticPageDTO[];
  initialSettings: PublicSiteSettingsDTO;
}

const STATIC_TABS = [
  { key: "about", label: "À propos" },
  { key: "cgv", label: "CGV", defaultTitle: "Conditions générales de vente" },
  { key: "mentions-legales", label: "Mentions légales", defaultTitle: "Mentions légales" },
  { key: "retours", label: "Retours & échanges", defaultTitle: "Politique de livraison & retours" },
];

export function AdminPagesCmsManager({
  initialPages,
  initialSettings,
}: AdminPagesCmsManagerProps) {
  const { notify } = useAdminToast();
  const [activeTab, setActiveTab] = useState("about");
  const [saving, setSaving] = useState(false);

  // About config state
  const [about, setAbout] = useState<AboutConfig>(initialSettings.aboutConfig);
  const [storyText, setStoryText] = useState(
    initialSettings.aboutConfig.storyParagraphs.join("\n\n")
  );

  // Static pages map (pre-populate defaults on fresh production DB so every tab is always editable)
  const [pagesMap, setPagesMap] = useState<Record<string, StaticPageDTO>>(() => {
    const map: Record<string, StaticPageDTO> = {};
    for (const tab of STATIC_TABS) {
      if (tab.key === "about") continue;
      map[tab.key] = {
        id: `draft-${tab.key}`,
        slug: tab.key,
        title: tab.defaultTitle ?? tab.label,
        content: `## ${tab.defaultTitle ?? tab.label}\n\nRédigez ici le contenu de cette page.`,
        seoDescription: "",
        isPublished: true,
        updatedAt: new Date().toISOString(),
      };
    }
    for (const p of initialPages) map[p.slug] = p;
    return map;
  });

  async function saveAbout(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const updatedAbout: AboutConfig = {
        ...about,
        storyParagraphs: storyText
          .split(/\n\n+/)
          .map((p) => p.trim())
          .filter(Boolean),
      };
      await updateAdminSettings({ aboutConfig: updatedAbout });
      setAbout(updatedAbout);
      notify("Page « À propos » enregistrée.");
    } catch {
      notify("Impossible d'enregistrer la page À propos.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function saveStatic(e: React.FormEvent, slug: string) {
    e.preventDefault();
    const current = pagesMap[slug];
    if (!current) return;
    setSaving(true);
    try {
      const saved = await saveAdminStaticPage(slug, {
        title: current.title,
        content: current.content,
        seoDescription: current.seoDescription,
        isPublished: current.isPublished,
      });
      setPagesMap((prev) => ({ ...prev, [slug]: saved }));
      notify(`Page « ${saved.title} » enregistrée.`);
    } catch {
      notify("Impossible d'enregistrer cette page.", "error");
    } finally {
      setSaving(false);
    }
  }

  const currentPage = pagesMap[activeTab];

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
          Contenu CMS
        </span>
        <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
          Pages statiques &amp; À propos
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATIC_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "min-h-10 border px-4 text-xs font-semibold transition-colors cursor-pointer",
              activeTab === tab.key
                ? "border-ink bg-ink text-cream"
                : "border-hairline bg-surface text-ink hover:border-bronze"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "about" ? (
        <form
          onSubmit={saveAbout}
          className="max-w-3xl space-y-5 border border-hairline bg-surface p-6"
        >
          <h2 className="font-serif text-2xl font-medium text-ink">
            Configuration de la page À propos
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase">Titre principal</label>
            <input
              type="text"
              value={about.heroTitle}
              onChange={(e) => setAbout({ ...about, heroTitle: e.target.value })}
              className="h-11 w-full border border-hairline px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase">Sous-titre</label>
            <textarea
              rows={2}
              value={about.heroSubtitle}
              onChange={(e) => setAbout({ ...about, heroSubtitle: e.target.value })}
              className="w-full border border-hairline p-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase">Titre de l&apos;histoire</label>
            <input
              type="text"
              value={about.storyTitle}
              onChange={(e) => setAbout({ ...about, storyTitle: e.target.value })}
              className="h-11 w-full border border-hairline px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase">
              Paragraphes (séparés par une ligne vide)
            </label>
            <textarea
              rows={6}
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
              className="w-full border border-hairline p-3 text-sm leading-relaxed"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase">Citation mise en avant</label>
            <input
              type="text"
              value={about.craftsmanshipQuote}
              onChange={(e) => setAbout({ ...about, craftsmanshipQuote: e.target.value })}
              className="h-11 w-full border border-hairline px-3.5 text-sm"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase">Visuel de la page</span>
            <ImageUploader
              value={about.imageUrl || null}
              onChange={(url) => setAbout({ ...about, imageUrl: url ?? "" })}
            />
          </div>

          <div className="space-y-3 border-t border-hairline pt-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase text-bronze">
                Piliers / Engagements affichés
              </span>
              <button
                type="button"
                onClick={() =>
                  setAbout({
                    ...about,
                    pillars: [...about.pillars, { title: "", description: "" }],
                  })
                }
                className="inline-flex items-center gap-1.5 border border-hairline px-3 py-1.5 text-xs font-medium text-ink hover:border-bronze cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ajouter un pilier</span>
              </button>
            </div>
            {about.pillars.map((pillar, idx) => (
              <div
                key={idx}
                className="grid gap-2 border border-hairline bg-cream/40 p-3 sm:grid-cols-[1fr_1.5fr_auto]"
              >
                <input
                  type="text"
                  placeholder="Titre du pilier"
                  value={pillar.title}
                  onChange={(e) =>
                    setAbout({
                      ...about,
                      pillars: about.pillars.map((p, i) =>
                        i === idx ? { ...p, title: e.target.value } : p
                      ),
                    })
                  }
                  className="h-10 border border-hairline bg-surface px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Description courte"
                  value={pillar.description}
                  onChange={(e) =>
                    setAbout({
                      ...about,
                      pillars: about.pillars.map((p, i) =>
                        i === idx ? { ...p, description: e.target.value } : p
                      ),
                    })
                  }
                  className="h-10 border border-hairline bg-surface px-3 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    setAbout({
                      ...about,
                      pillars: about.pillars.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label="Supprimer ce pilier"
                  className="inline-flex h-10 w-10 items-center justify-center border border-hairline text-danger hover:bg-danger-bg cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-gold-primary inline-flex min-h-11 items-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? "Enregistrement..." : "Enregistrer À propos"}</span>
          </button>
        </form>
      ) : currentPage ? (
        <form
          onSubmit={(e) => void saveStatic(e, activeTab)}
          className="max-w-3xl space-y-5 border border-hairline bg-surface p-6"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase">Titre de la page</label>
            <input
              type="text"
              required
              value={currentPage.title}
              onChange={(e) =>
                setPagesMap((prev) => ({
                  ...prev,
                  [activeTab]: { ...currentPage, title: e.target.value },
                }))
              }
              className="h-11 w-full border border-hairline px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase">
              Description SEO (optionnel)
            </label>
            <input
              type="text"
              value={currentPage.seoDescription ?? ""}
              onChange={(e) =>
                setPagesMap((prev) => ({
                  ...prev,
                  [activeTab]: { ...currentPage, seoDescription: e.target.value },
                }))
              }
              className="h-11 w-full border border-hairline px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase">
              Contenu (titres avec « ## », gras avec « **texte** »)
            </label>
            <textarea
              rows={14}
              required
              value={currentPage.content}
              onChange={(e) =>
                setPagesMap((prev) => ({
                  ...prev,
                  [activeTab]: { ...currentPage, content: e.target.value },
                }))
              }
              className="w-full border border-hairline p-3.5 font-mono text-xs leading-relaxed"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-gold-primary inline-flex min-h-11 items-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? "Enregistrement..." : "Enregistrer la page"}</span>
          </button>
        </form>
      ) : null}
    </div>
  );
}
