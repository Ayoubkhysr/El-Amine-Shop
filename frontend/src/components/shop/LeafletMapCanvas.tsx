"use client";

import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { StoreDTO } from "@alamine/shared";
import { formatDistanceKm } from "@/lib/haversine";

interface LeafletMapCanvasProps {
  stores: Array<{ store: StoreDTO; distanceKm: number | null }>;
  selectedStoreId: string | null;
  onSelectStore: (storeId: string) => void;
  userCoords: { lat: number; lng: number } | null;
  locale: string;
}

function createBoutiqueIcon(isSelected: boolean): L.DivIcon {
  const fill = isSelected ? "#2B1B0E" : "#8A5A24";
  const ring = isSelected ? "#F7AE41" : "#FFFBF4";
  const size = isSelected ? 40 : 34;

  return L.divIcon({
    className: "elamine-map-pin",
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 4],
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 42" fill="none" aria-hidden="true">
      <path d="M18 1C9.163 1 2 8.163 2 17c0 10.6 14.3 22.8 15.1 23.48a1.4 1.4 0 0 0 1.8 0C19.7 39.8 34 27.6 34 17 34 8.163 26.837 1 18 1Z" fill="${fill}" stroke="${ring}" stroke-width="2.2"/>
      <circle cx="18" cy="16.5" r="5.5" fill="#F7AE41"/>
    </svg>`,
  });
}

function createUserLocationIcon(): L.DivIcon {
  return L.divIcon({
    className: "elamine-user-pin",
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:rgba(43,27,14,0.18);display:flex;align-items:center;justify-content:center;">
      <div style="width:12px;height:12px;border-radius:9999px;background:#2B1B0E;border:2.5px solid #FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></div>
    </div>`,
  });
}

function MapViewportController({
  center,
  zoom,
}: {
  center: [number, number];
  zoom: number;
}) {
  const map = useMap();

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      map.setView(center, zoom, { animate: false });
    } else {
      map.flyTo(center, zoom, { duration: 0.75 });
    }
  }, [map, center, zoom]);

  return null;
}

export default function LeafletMapCanvas({
  stores,
  selectedStoreId,
  onSelectStore,
  userCoords,
  locale,
}: LeafletMapCanvasProps) {
  const selectedStore =
    stores.find((s) => s.store.id === selectedStoreId)?.store ??
    stores[0]?.store ??
    null;

  const center = useMemo<[number, number]>(() => {
    if (selectedStore) {
      return [selectedStore.latitude, selectedStore.longitude];
    }
    return [35.8256, 10.6084]; // Tunisia center fallback
  }, [selectedStore]);

  const zoom = selectedStoreId ? 13 : 7;
  const userIcon = useMemo(() => createUserLocationIcon(), []);

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom={false}
      className="h-full w-full z-0"
      aria-label="Carte interactive des boutiques El Amine Shop en Tunisie"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapViewportController center={center} zoom={zoom} />

      {userCoords ? (
        <Marker position={[userCoords.lat, userCoords.lng]} icon={userIcon}>
          <Popup>
            <div className="font-sans text-xs text-ink">
              <strong>Votre position actuelle</strong>
            </div>
          </Popup>
        </Marker>
      ) : null}

      {stores.map(({ store, distanceKm }) => {
        const isSelected = store.id === selectedStoreId;
        const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${store.latitude},${store.longitude}`;
        return (
          <Marker
            key={store.id}
            position={[store.latitude, store.longitude]}
            icon={createBoutiqueIcon(isSelected)}
            eventHandlers={{
              click: () => onSelectStore(store.id),
            }}
          >
            <Popup>
              <div className="min-w-[200px] space-y-1.5 font-sans text-xs text-[#2B1B0E]">
                <p className="font-serif text-base font-semibold leading-snug text-[#2B1B0E]">
                  {store.name}
                </p>
                <p className="text-[#634d3a]">
                  {store.address}, {store.city}
                </p>
                {store.openingHours ? (
                  <p className="text-[#6b5744]">{store.openingHours}</p>
                ) : null}
                {distanceKm !== null ? (
                  <p className="font-semibold text-[#8A5A24]">
                    À {formatDistanceKm(distanceKm, locale)} de vous
                  </p>
                ) : null}
                <div className="pt-1.5 flex items-center gap-3">
                  {store.phone ? (
                    <a
                      href={`tel:${store.phone.replace(/\s+/g, "")}`}
                      className="font-semibold text-[#8A5A24] underline"
                    >
                      Appeler
                    </a>
                  ) : null}
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#2B1B0E] underline"
                  >
                    Itinéraire
                  </a>
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
