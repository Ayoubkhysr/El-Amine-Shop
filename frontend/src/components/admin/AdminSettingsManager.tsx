"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import type {
  DeliveryZoneDTO,
  PublicSiteSettingsDTO,
  StoreDTO,
} from "@alamine/shared";
import {
  createAdminDeliveryZone,
  createAdminStore,
  deleteAdminDeliveryZone,
  deleteAdminStore,
  getAdminDeliveryZones,
  getAdminStores,
  parseAdminStoreLocation,
  updateAdminDeliveryZone,
  updateAdminSettings,
  updateAdminStore,
} from "@/lib/services/admin.service";
import { ApiClientError } from "@/lib/api-client";
import { formatPrice } from "@/lib/format";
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
import { cn } from "@/lib/utils";

interface AdminSettingsManagerProps {
  initialSettings: PublicSiteSettingsDTO;
  initialZones: DeliveryZoneDTO[];
  initialStores: StoreDTO[];
}

export function AdminSettingsManager({
  initialSettings,
  initialZones,
  initialStores,
}: AdminSettingsManagerProps) {
  const { notify } = useAdminToast();
  const [tab, setTab] = useState<"shop" | "delivery" | "stores">("shop");

  // --- Shop info state ---
  const [shopName, setShopName] = useState(initialSettings.shopName);
  const [tagline, setTagline] = useState(initialSettings.tagline);
  const [email, setEmail] = useState(initialSettings.email);
  const [phone, setPhone] = useState(initialSettings.phone);
  const [whatsapp, setWhatsapp] = useState(initialSettings.whatsapp ?? "");
  const [address, setAddress] = useState(initialSettings.address);
  const [currency, setCurrency] = useState(initialSettings.currency);
  const [locale, setLocale] = useState(initialSettings.locale);
  const [freeThreshold, setFreeThreshold] = useState(
    String(initialSettings.freeShippingThreshold)
  );
  const [defaultFee, setDefaultFee] = useState(String(initialSettings.defaultShippingFee));
  const [instagram, setInstagram] = useState(initialSettings.socialLinks.instagram ?? "");
  const [facebook, setFacebook] = useState(initialSettings.socialLinks.facebook ?? "");
  const [tiktok, setTiktok] = useState(initialSettings.socialLinks.tiktok ?? "");
  const [paymentMethods, setPaymentMethods] = useState(initialSettings.paymentMethods);
  const [savingShop, setSavingShop] = useState(false);

  // --- Delivery zones state ---
  const [zones, setZones] = useState<DeliveryZoneDTO[]>(initialZones);
  const [zoneDialogOpen, setZoneDialogOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<DeliveryZoneDTO | null>(null);
  const [zoneName, setZoneName] = useState("");
  const [zoneGovs, setZoneGovs] = useState("");
  const [zoneFee, setZoneFee] = useState("7");
  const [zoneFree, setZoneFree] = useState("150");
  const [zoneDays, setZoneDays] = useState("24-48h");
  const [savingZone, setSavingZone] = useState(false);
  const [deleteZoneTarget, setDeleteZoneTarget] = useState<DeliveryZoneDTO | null>(null);

  // --- Stores & GPS Parser state ---
  const [stores, setStores] = useState<StoreDTO[]>(initialStores);
  const [storeDialogOpen, setStoreDialogOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<StoreDTO | null>(null);
  const [storeName, setStoreName] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [storeCity, setStoreCity] = useState("");
  const [storePhone, setStorePhone] = useState("");
  const [storeHours, setStoreHours] = useState("");
  const [rawLocation, setRawLocation] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [parsingLocation, setParsingLocation] = useState(false);
  const [parseMessage, setParseMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [savingStore, setSavingStore] = useState(false);
  const [deleteStoreTarget, setDeleteStoreTarget] = useState<StoreDTO | null>(null);

  async function saveShopSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingShop(true);
    try {
      await updateAdminSettings({
        shopName: shopName.trim(),
        tagline: tagline.trim(),
        email: email.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || null,
        address: address.trim(),
        currency: currency.trim().toUpperCase(),
        locale: locale.trim(),
        freeShippingThreshold: Number(freeThreshold) || 0,
        defaultShippingFee: Number(defaultFee) || 0,
        socialLinks: {
          instagram: instagram.trim() || undefined,
          facebook: facebook.trim() || undefined,
          tiktok: tiktok.trim() || undefined,
        },
        paymentMethods,
      });
      notify("Paramètres de la boutique enregistrés.");
    } catch (err) {
      notify(
        err instanceof ApiClientError ? err.message : "Enregistrement impossible.",
        "error"
      );
    } finally {
      setSavingShop(false);
    }
  }

  // --- Delivery Zone Handlers ---
  function openNewZone() {
    setEditingZone(null);
    setZoneName("");
    setZoneGovs("");
    setZoneFee("7");
    setZoneFree("150");
    setZoneDays("24-48h");
    setZoneDialogOpen(true);
  }

  function openEditZone(z: DeliveryZoneDTO) {
    setEditingZone(z);
    setZoneName(z.name);
    setZoneGovs(z.governorates.join(", "));
    setZoneFee(String(z.fee));
    setZoneFree(z.freeShippingThreshold !== null ? String(z.freeShippingThreshold) : "");
    setZoneDays(z.estimatedDays);
    setZoneDialogOpen(true);
  }

  async function saveZone(e: React.FormEvent) {
    e.preventDefault();
    const governorates = zoneGovs
      .split(",")
      .map((g) => g.trim())
      .filter(Boolean);
    if (!zoneName.trim() || governorates.length === 0) return;

    setSavingZone(true);
    try {
      const payload = {
        name: zoneName.trim(),
        governorates,
        fee: Number(zoneFee) || 0,
        freeShippingThreshold: zoneFree !== "" ? Number(zoneFree) : null,
        estimatedDays: zoneDays.trim() || "24-48h",
        isActive: true,
      };
      if (editingZone) {
        await updateAdminDeliveryZone(editingZone.id, payload);
        notify("Zone de livraison mise à jour.");
      } else {
        await createAdminDeliveryZone(payload);
        notify("Zone de livraison ajoutée.");
      }
      setZoneDialogOpen(false);
      setZones(await getAdminDeliveryZones());
    } catch {
      notify("Impossible d'enregistrer la zone.", "error");
    } finally {
      setSavingZone(false);
    }
  }

  async function confirmDeleteZone() {
    if (!deleteZoneTarget) return;
    await deleteAdminDeliveryZone(deleteZoneTarget.id);
    notify("Zone supprimée.");
    setDeleteZoneTarget(null);
    setZones(await getAdminDeliveryZones());
  }

  // --- Store & GPS Parser Handlers ---
  function openNewStore() {
    setEditingStore(null);
    setStoreName("");
    setStoreAddress("");
    setStoreCity("");
    setStorePhone("");
    setStoreHours("Lun–Sam : 09h30 – 20h00");
    setRawLocation("");
    setLatitude("");
    setLongitude("");
    setParseMessage(null);
    setStoreDialogOpen(true);
  }

  function openEditStore(s: StoreDTO) {
    setEditingStore(s);
    setStoreName(s.name);
    setStoreAddress(s.address);
    setStoreCity(s.city);
    setStorePhone(s.phone ?? "");
    setStoreHours(s.openingHours ?? "");
    setRawLocation(s.rawLocationInput ?? `${s.latitude}, ${s.longitude}`);
    setLatitude(String(s.latitude));
    setLongitude(String(s.longitude));
    setParseMessage(null);
    setStoreDialogOpen(true);
  }

  async function handleParseLocation() {
    if (!rawLocation.trim()) return;
    setParsingLocation(true);
    setParseMessage(null);
    try {
      const parsed = await parseAdminStoreLocation(rawLocation.trim());
      setLatitude(String(parsed.latitude));
      setLongitude(String(parsed.longitude));
      setParseMessage({
        type: "ok",
        text: `Coordonnées extraites (${parsed.latitude}, ${parsed.longitude}).`,
      });
    } catch (err) {
      setParseMessage({
        type: "err",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Impossible de résoudre ce lien. Veuillez saisir la latitude et la longitude manuellement.",
      });
    } finally {
      setParsingLocation(false);
    }
  }

  async function saveStore(e: React.FormEvent) {
    e.preventDefault();
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      setParseMessage({
        type: "err",
        text: "Veuillez indiquer une latitude et une longitude numériques valides.",
      });
      return;
    }

    setSavingStore(true);
    try {
      const payload = {
        name: storeName.trim(),
        address: storeAddress.trim(),
        city: storeCity.trim(),
        phone: storePhone.trim() || null,
        openingHours: storeHours.trim() || null,
        latitude: lat,
        longitude: lng,
        rawLocationInput: rawLocation.trim() || `${lat}, ${lng}`,
        isActive: true,
        sortOrder: editingStore ? editingStore.sortOrder : stores.length + 1,
      };
      if (editingStore) {
        await updateAdminStore(editingStore.id, payload);
        notify("Point de vente mis à jour.");
      } else {
        await createAdminStore(payload);
        notify("Point de vente ajouté et affiché sur la carte.");
      }
      setStoreDialogOpen(false);
      setStores(await getAdminStores());
    } catch {
      notify("Impossible d'enregistrer le point de vente.", "error");
    } finally {
      setSavingStore(false);
    }
  }

  async function confirmDeleteStore() {
    if (!deleteStoreTarget) return;
    await deleteAdminStore(deleteStoreTarget.id);
    notify("Point de vente supprimé.");
    setDeleteStoreTarget(null);
    setStores(await getAdminStores());
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
          Configuration
        </span>
        <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
          Paramètres &amp; points de vente
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "shop", label: "Boutique & Paiement" },
            { key: "delivery", label: `Zones de livraison (${zones.length})` },
            { key: "stores", label: `Points de vente (${stores.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "min-h-10 border px-4 text-xs font-semibold transition-colors cursor-pointer",
              tab === t.key
                ? "border-ink bg-ink text-cream"
                : "border-hairline bg-surface text-ink hover:border-bronze"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Shop Info & Payment Methods */}
      {tab === "shop" ? (
        <form
          onSubmit={saveShopSettings}
          className="max-w-3xl space-y-6 border border-hairline bg-surface p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Nom de la boutique</label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Email contact</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Téléphone</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">WhatsApp</label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase">Adresse principale</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase">Description courte</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Devise (ex. TND)</label>
              <input
                type="text"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                className="h-11 w-full border border-hairline px-3.5 text-sm uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Locale (ex. fr-TN)</label>
              <input
                type="text"
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">
                Seuil livraison offerte ({currency})
              </label>
              <input
                type="number"
                step="0.001"
                value={freeThreshold}
                onChange={(e) => setFreeThreshold(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">
                Frais livraison par défaut ({currency})
              </label>
              <input
                type="number"
                step="0.001"
                value={defaultFee}
                onChange={(e) => setDefaultFee(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Instagram URL</label>
              <input
                type="url"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Facebook URL</label>
              <input
                type="url"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase">TikTok URL</label>
              <input
                type="url"
                value={tiktok}
                onChange={(e) => setTiktok(e.target.value)}
                className="h-11 w-full border border-hairline px-3.5 text-sm"
              />
            </div>
          </div>

          {/* Payment Methods */}
          <div className="border-t border-hairline pt-5 space-y-3">
            <h2 className="font-serif text-2xl font-medium text-ink">
              Méthodes de paiement
            </h2>
            {paymentMethods.map((pm, idx) => (
              <div
                key={pm.code}
                className="flex items-start justify-between gap-4 border border-hairline bg-cream/60 p-4"
              >
                <div>
                  <strong className="text-sm text-ink">{pm.label}</strong>
                  <p className="text-xs text-ink-muted">{pm.description}</p>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={pm.enabled}
                    onChange={(e) =>
                      setPaymentMethods((prev) =>
                        prev.map((m, i) =>
                          i === idx ? { ...m, enabled: e.target.checked } : m
                        )
                      )
                    }
                    className="h-4 w-4 accent-bronze"
                  />
                  <span>Actif</span>
                </label>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={savingShop}
            className="btn-gold-primary inline-flex min-h-11 items-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{savingShop ? "Enregistrement..." : "Enregistrer les paramètres"}</span>
          </button>
        </form>
      ) : null}

      {/* TAB 2: Delivery Zones */}
      {tab === "delivery" ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openNewZone}
              className="btn-gold-primary inline-flex min-h-11 items-center gap-2 px-5 text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter une zone</span>
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {zones.map((z) => (
              <article key={z.id} className="border border-hairline bg-surface p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-ink">{z.name}</h2>
                    <p className="text-xs font-semibold text-bronze">
                      Tarif : {formatPrice(z.fee, currency, locale)} • Délai : {z.estimatedDays}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEditZone(z)}
                      aria-label={`Modifier ${z.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink hover:border-bronze cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteZoneTarget(z)}
                      aria-label={`Supprimer ${z.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-danger hover:bg-danger-bg cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-ink-body">{z.governorates.join(", ")}</p>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 3: Stores + GPS Parser */}
      {tab === "stores" ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openNewStore}
              className="btn-gold-primary inline-flex min-h-11 items-center gap-2 px-5 text-xs font-semibold uppercase tracking-[0.1em] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter un point de vente</span>
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {stores.map((s) => (
              <article key={s.id} className="border border-hairline bg-surface p-5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-ink">{s.name}</h2>
                    <Badge variant={s.isActive ? "success" : "outline"} className="mt-1">
                      {s.city}
                    </Badge>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEditStore(s)}
                      aria-label={`Modifier ${s.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-ink hover:border-bronze cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteStoreTarget(s)}
                      aria-label={`Supprimer ${s.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center border border-hairline text-danger hover:bg-danger-bg cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-ink-body">{s.address}</p>
                {s.openingHours ? <p className="text-xs text-ink-muted">{s.openingHours}</p> : null}
                <p className="flex items-center gap-1.5 text-xs font-mono text-bronze">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {s.latitude.toFixed(5)}, {s.longitude.toFixed(5)}
                  </span>
                </p>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {/* Delivery Zone Modal */}
      <Dialog open={zoneDialogOpen} onOpenChange={setZoneDialogOpen}>
        <DialogContent className="rounded-none max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-3xl">
              {editingZone ? "Modifier la zone" : "Nouvelle zone de livraison"}
            </DialogTitle>
            <DialogDescription>
              Listez les gouvernorats séparés par des virgules.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveZone} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Nom de la zone *</label>
              <input
                type="text"
                required
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
                className="h-11 w-full border border-hairline px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">
                Gouvernorats (séparés par des virgules) *
              </label>
              <textarea
                rows={3}
                required
                value={zoneGovs}
                onChange={(e) => setZoneGovs(e.target.value)}
                placeholder="Tunis, Ariana, Ben Arous, Manouba"
                className="w-full border border-hairline p-3 text-sm"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Tarif ({currency})</label>
                <input
                  type="number"
                  step="0.001"
                  required
                  value={zoneFee}
                  onChange={(e) => setZoneFee(e.target.value)}
                  className="h-11 w-full border border-hairline px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Offert dès</label>
                <input
                  type="number"
                  step="0.001"
                  value={zoneFree}
                  onChange={(e) => setZoneFree(e.target.value)}
                  className="h-11 w-full border border-hairline px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Délai</label>
                <input
                  type="text"
                  required
                  value={zoneDays}
                  onChange={(e) => setZoneDays(e.target.value)}
                  placeholder="24-48h"
                  className="h-11 w-full border border-hairline px-3 text-sm"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setZoneDialogOpen(false)} className="rounded-none">
                Annuler
              </Button>
              <Button type="submit" variant="primary" disabled={savingZone} className="rounded-none">
                {savingZone ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Store Modal with GPS / Plus Code / Google Maps URL Parser */}
      <Dialog open={storeDialogOpen} onOpenChange={setStoreDialogOpen}>
        <DialogContent className="rounded-none max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-3xl">
              {editingStore ? "Modifier le point de vente" : "Nouveau point de vente"}
            </DialogTitle>
            <DialogDescription>
              Collez des coordonnées GPS (lat, lng), un Plus Code complet ou un lien Google Maps.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveStore} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Nom de la boutique *</label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="Boutique El Amine — ..."
                className="h-11 w-full border border-hairline px-3 text-sm"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Ville *</label>
                <input
                  type="text"
                  required
                  value={storeCity}
                  onChange={(e) => setStoreCity(e.target.value)}
                  className="h-11 w-full border border-hairline px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase">Téléphone</label>
                <input
                  type="text"
                  value={storePhone}
                  onChange={(e) => setStorePhone(e.target.value)}
                  className="h-11 w-full border border-hairline px-3 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Adresse *</label>
              <input
                type="text"
                required
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                className="h-11 w-full border border-hairline px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase">Horaires</label>
              <input
                type="text"
                value={storeHours}
                onChange={(e) => setStoreHours(e.target.value)}
                placeholder="Lun–Sam : 09h30 – 20h00"
                className="h-11 w-full border border-hairline px-3 text-sm"
              />
            </div>

            {/* Smart GPS Parser */}
            <div className="border border-hairline bg-cream p-4 space-y-3">
              <label className="block text-xs font-semibold uppercase text-bronze">
                Localisation GPS / Plus Code / Lien Google Maps
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={rawLocation}
                  onChange={(e) => setRawLocation(e.target.value)}
                  placeholder="36.8432, 10.2681 ou 8F8GR7V9+76 ou https://maps.google.com/..."
                  className="h-11 flex-1 border border-hairline bg-surface px-3 text-xs"
                />
                <button
                  type="button"
                  disabled={parsingLocation}
                  onClick={() => void handleParseLocation()}
                  className="min-h-11 bg-ink px-4 text-xs font-semibold text-cream hover:bg-bronze disabled:opacity-50 cursor-pointer"
                >
                  {parsingLocation ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Extraire"
                  )}
                </button>
              </div>
              {parseMessage ? (
                <p
                  role="status"
                  className={cn(
                    "flex items-start gap-2 text-xs",
                    parseMessage.type === "ok" ? "text-success" : "text-danger"
                  )}
                >
                  {parseMessage.type === "ok" ? (
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{parseMessage.text}</span>
                </p>
              ) : null}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-ink-muted">Latitude *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="36.8432"
                    className="h-10 w-full border border-hairline bg-surface px-3 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-ink-muted">Longitude *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="10.2681"
                    className="h-10 w-full border border-hairline bg-surface px-3 text-xs tabular-nums"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStoreDialogOpen(false)} className="rounded-none">
                Annuler
              </Button>
              <Button type="submit" variant="primary" disabled={savingStore} className="rounded-none">
                {savingStore ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteZoneTarget}
        onOpenChange={(open) => (!open ? setDeleteZoneTarget(null) : undefined)}
        title="Supprimer cette zone ?"
        description={deleteZoneTarget ? `Supprimer la zone « ${deleteZoneTarget.name} » ?` : ""}
        onConfirm={confirmDeleteZone}
      />

      <ConfirmDeleteDialog
        open={!!deleteStoreTarget}
        onOpenChange={(open) => (!open ? setDeleteStoreTarget(null) : undefined)}
        title="Supprimer ce point de vente ?"
        description={deleteStoreTarget ? `Supprimer « ${deleteStoreTarget.name} » de la carte ?` : ""}
        onConfirm={confirmDeleteStore}
      />
    </div>
  );
}
