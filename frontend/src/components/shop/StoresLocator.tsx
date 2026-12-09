"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  Clock,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  X,
} from "lucide-react";
import type { StoreDTO } from "@alamine/shared";
import { formatDistanceKm, rankStoresByDistance } from "@/lib/haversine";
import { cn } from "@/lib/utils";

const LeafletMapCanvas = dynamic(() => import("./LeafletMapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-cream text-sm text-ink-muted">
      Chargement de la carte interactive...
    </div>
  ),
});

interface StoresLocatorProps {
  stores: StoreDTO[];
  locale: string;
}

export function StoresLocator({ stores, locale }: StoresLocatorProps) {
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(
    stores[0]?.id ?? null
  );
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const rankedStores = useMemo(
    () => rankStoresByDistance(stores, userCoords),
    [stores, userCoords]
  );

  const nearestEntry = userCoords && rankedStores.length > 0 ? rankedStores[0] : null;

  function handleLocateMe() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeoError("La géolocalisation n'est pas prise en charge par votre navigateur.");
      return;
    }

    setIsLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserCoords(coords);
        const sorted = rankStoresByDistance(stores, coords);
        if (sorted[0]) {
          setSelectedStoreId(sorted[0].store.id);
        }
        setIsLocating(false);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            "Autorisation de géolocalisation refusée. Vous pouvez parcourir nos boutiques directement dans la liste ou sur la carte."
          );
        } else if (err.code === err.TIMEOUT) {
          setGeoError(
            "La détection de votre position a pris trop de temps. Veuillez réessayer."
          );
        } else {
          setGeoError(
            "Impossible de déterminer votre position actuellement. Veuillez réessayer."
          );
        }
        setIsLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  function handleClearLocation() {
    setUserCoords(null);
    setGeoError(null);
    setSelectedStoreId(stores[0]?.id ?? null);
  }

  if (stores.length === 0) {
    return (
      <section className="boutique-container py-16">
        <div className="border border-hairline bg-cream p-10 text-center">
          <MapPin className="mx-auto h-8 w-8 text-bronze" aria-hidden="true" />
          <h2 className="mt-4 font-serif text-3xl font-medium text-ink">
            Aucune boutique publiée pour le moment
          </h2>
          <p className="mt-2 text-sm text-ink-body">
            Nos points de vente seront bientôt affichés ici. Vous pouvez commander en ligne avec livraison partout en Tunisie.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="boutique-container py-14 sm:py-20">
      {/* Header & Geolocation Action Bar */}
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-bronze">
            Carte interactive
          </span>
          <h2 className="mt-3 font-serif text-[36px] font-medium leading-[1.04] text-ink sm:text-[48px]">
            Trouvez votre <em>boutique</em>
          </h2>
          <p className="mt-2.5 text-sm text-ink-body">
            Cliquez sur une boutique pour la situer sur la carte ou activez la géolocalisation pour calculer la plus proche.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isLocating}
            onClick={handleLocateMe}
            className="btn-gold-primary inline-flex min-h-12 items-center justify-center gap-2.5 px-5 text-xs font-semibold uppercase tracking-[0.1em] disabled:opacity-60 cursor-pointer"
          >
            {isLocating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Localisation en cours...</span>
              </>
            ) : (
              <>
                <LocateFixed className="h-4 w-4" aria-hidden="true" />
                <span>Boutique la plus proche</span>
              </>
            )}
          </button>

          {userCoords ? (
            <button
              type="button"
              onClick={handleClearLocation}
              aria-label="Effacer ma position"
              className="inline-flex min-h-12 items-center gap-1.5 border border-hairline px-4 text-xs font-semibold text-ink hover:border-bronze cursor-pointer"
            >
              <X className="h-4 w-4 text-bronze" aria-hidden="true" />
              <span>Réinitialiser</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Geolocation Result or Error Notice */}
      {nearestEntry && nearestEntry.distanceKm !== null ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-7 flex flex-wrap items-center justify-between gap-4 border border-bronze/40 bg-cream px-5 py-4 text-sm text-ink"
        >
          <div className="flex items-center gap-3">
            <Navigation className="h-4.5 w-4.5 shrink-0 text-bronze" aria-hidden="true" />
            <span>
              Boutique la plus proche :{" "}
              <strong className="font-semibold text-ink">
                {nearestEntry.store.name}
              </strong>{" "}
              à{" "}
              <strong className="font-semibold tabular-nums text-bronze">
                {formatDistanceKm(nearestEntry.distanceKm, locale)}
              </strong>
            </span>
          </div>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${nearestEntry.store.latitude},${nearestEntry.store.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-bronze hover:underline underline-offset-4"
          >
            <span>Ouvrir l&apos;itinéraire</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      ) : null}

      {geoError ? (
        <div
          role="alert"
          className="mb-7 flex items-start gap-3 border border-warning/35 bg-warning-bg px-5 py-4 text-sm text-warning"
        >
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
          <p>{geoError}</p>
        </div>
      ) : null}

      {/* Two-Column Store List + Interactive Leaflet Map */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Store Cards List */}
        <div className="lg:col-span-5 space-y-4">
          {rankedStores.map(({ store, distanceKm }, index) => {
            const isSelected = store.id === selectedStoreId;
            const isNearest = Boolean(userCoords) && index === 0;
            const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${store.latitude},${store.longitude}`;

            return (
              <article
                key={store.id}
                className={cn(
                  "border p-5 sm:p-6 transition-colors",
                  isSelected
                    ? "border-bronze bg-cream"
                    : "border-hairline bg-surface hover:border-gold-deep"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedStoreId(store.id)}
                    className="text-start cursor-pointer"
                  >
                    <h3 className="font-serif text-2xl font-medium leading-snug text-ink hover:text-bronze transition-colors">
                      {store.name}
                    </h3>
                  </button>

                  {isNearest ? (
                    <span className="bg-ink px-2.5 py-1 text-xs font-semibold text-cream">
                      La plus proche
                    </span>
                  ) : null}
                </div>

                {distanceKm !== null ? (
                  <p className="mt-2 text-xs font-semibold tabular-nums text-bronze">
                    Distance estimée : {formatDistanceKm(distanceKm, locale)}
                  </p>
                ) : null}

                <div className="mt-3.5 space-y-2 text-sm text-ink-body">
                  <p className="flex items-start gap-2.5">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-bronze"
                      aria-hidden="true"
                    />
                    <span>
                      {store.address}, {store.city}
                    </span>
                  </p>
                  {store.openingHours ? (
                    <p className="flex items-center gap-2.5">
                      <Clock
                        className="h-4 w-4 shrink-0 text-bronze"
                        aria-hidden="true"
                      />
                      <span>{store.openingHours}</span>
                    </p>
                  ) : null}
                  {store.phone ? (
                    <p className="flex items-center gap-2.5">
                      <Phone
                        className="h-4 w-4 shrink-0 text-bronze"
                        aria-hidden="true"
                      />
                      <a
                        href={`tel:${store.phone.replace(/\s+/g, "")}`}
                        className="font-medium text-bronze hover:underline"
                      >
                        {store.phone}
                      </a>
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 pt-3 border-t border-hairline">
                  <button
                    type="button"
                    onClick={() => setSelectedStoreId(store.id)}
                    className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink hover:text-bronze cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5 text-bronze" aria-hidden="true" />
                    <span>Voir sur la carte</span>
                  </button>
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ms-auto inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-bronze hover:underline underline-offset-4"
                  >
                    <span>Itinéraire</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {/* Leaflet Map Container */}
        <div className="lg:col-span-7">
          <div className="h-[420px] sm:h-[520px] lg:h-[580px] w-full overflow-hidden border border-hairline bg-cream lg:sticky lg:top-28">
            <LeafletMapCanvas
              stores={rankedStores}
              selectedStoreId={selectedStoreId}
              onSelectStore={setSelectedStoreId}
              userCoords={userCoords}
              locale={locale}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
