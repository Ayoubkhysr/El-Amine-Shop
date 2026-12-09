import type { StoreDTO } from "@alamine/shared";

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function formatDistanceKm(distanceKm: number, locale: string = "fr-TN"): string {
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} m`;
  }
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: distanceKm < 10 ? 1 : 0,
    maximumFractionDigits: distanceKm < 10 ? 1 : 0,
  }).format(distanceKm);
  return `${formatted} km`;
}

export interface StoreWithDistance {
  store: StoreDTO;
  distanceKm: number | null;
}

export function rankStoresByDistance(
  stores: StoreDTO[],
  userCoords: { lat: number; lng: number } | null
): StoreWithDistance[] {
  if (!userCoords) {
    return stores.map((store) => ({ store, distanceKm: null }));
  }

  return stores
    .map((store) => ({
      store,
      distanceKm: haversineDistanceKm(
        userCoords.lat,
        userCoords.lng,
        store.latitude,
        store.longitude
      ),
    }))
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
}
