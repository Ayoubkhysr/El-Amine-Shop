import type { ParsedLocationDTO } from "@alamine/shared";

const OLC_ALPHABET = "23456789CFGHJMPQRVWX";
const PAIR_RESOLUTIONS = [20.0, 1.0, 0.05, 0.0025, 0.000125];

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/** Standard Open Location Code (full Plus Code, e.g. 8F8GR7V9+76) decoder */
export function decodeFullPlusCode(rawCode: string): { lat: number; lng: number } | null {
  const cleaned = rawCode.trim().toUpperCase().replace(/\s+/g, "");
  const plusIndex = cleaned.indexOf("+");
  if (plusIndex !== 8) return null; // Only full 8+ char Plus Codes are globally unambiguous without a reference city

  const code = cleaned.replace("+", "");
  if (code.length < 8) return null;

  let lat = 0;
  let lng = 0;
  let latPlace = 400;
  let lngPlace = 400;

  const pairCount = Math.min(5, Math.floor(code.length / 2));
  for (let i = 0; i < pairCount; i++) {
    const latChar = code[i * 2];
    const lngChar = code[i * 2 + 1];
    if (latChar === "0" && lngChar === "0") {
      latPlace = PAIR_RESOLUTIONS[i];
      lngPlace = PAIR_RESOLUTIONS[i];
      break;
    }
    const latVal = OLC_ALPHABET.indexOf(latChar);
    const lngVal = OLC_ALPHABET.indexOf(lngChar);
    if (latVal === -1 || lngVal === -1) return null;

    latPlace = PAIR_RESOLUTIONS[i];
    lngPlace = PAIR_RESOLUTIONS[i];
    lat += latVal * latPlace;
    lng += lngVal * lngPlace;
  }

  // Optional grid refinement beyond 10 chars
  if (code.length > 10) {
    for (let i = 10; i < Math.min(code.length, 15); i++) {
      const val = OLC_ALPHABET.indexOf(code[i]);
      if (val === -1) return null;
      const row = Math.floor(val / 4);
      const col = val % 4;
      latPlace /= 5;
      lngPlace /= 4;
      lat += row * latPlace;
      lng += col * lngPlace;
    }
  }

  const centerLat = lat - 90 + latPlace / 2;
  const centerLng = lng - 180 + lngPlace / 2;
  if (!isValidLatLng(centerLat, centerLng)) return null;

  return {
    lat: Number(centerLat.toFixed(6)),
    lng: Number(centerLng.toFixed(6)),
  };
}

function extractCoordsFromText(text: string): { lat: number; lng: number } | null {
  // 1. Direct "lat, lng" (e.g., "36.8432, 10.2681" or "36.8432 10.2681")
  const directMatch = text.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (directMatch) {
    const lat = Number(directMatch[1]);
    const lng = Number(directMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  // 2. Google Maps !3dLAT!4dLNG (exact pin coordinates)
  const bangMatch = text.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (bangMatch) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  // 3. Google Maps @LAT,LNG
  const atMatch = text.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  // 4. Query parameter ?q=LAT,LNG or ?ll=LAT,LNG or destination=LAT,LNG
  const queryMatch = text.match(
    /[?&](?:q|ll|query|destination)=(-?\d{1,2}\.\d+)(?:,|%2C)(-?\d{1,3}\.\d+)/i
  );
  if (queryMatch) {
    const lat = Number(queryMatch[1]);
    const lng = Number(queryMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  return null;
}

const SHORT_MAPS_HOSTS = new Set(["maps.app.goo.gl", "goo.gl", "g.co"]);

export async function parseLocationInput(rawInput: string): Promise<ParsedLocationDTO | null> {
  const input = rawInput.trim();
  if (!input) return null;

  // 1. Direct lat, lng
  const directOnly = input.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (directOnly) {
    const lat = Number(directOnly[1]);
    const lng = Number(directOnly[2]);
    if (isValidLatLng(lat, lng)) {
      return { latitude: lat, longitude: lng, source: "coordinates" };
    }
  }

  // 2. Full Open Location Code (Plus Code)
  const plusCodeMatch = input.match(/\b([23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{2,5})\b/i);
  if (plusCodeMatch) {
    const decoded = decodeFullPlusCode(plusCodeMatch[1]);
    if (decoded) {
      return { latitude: decoded.lat, longitude: decoded.lng, source: "plus_code" };
    }
  }

  // 3. Full Google Maps URL
  const fromUrl = extractCoordsFromText(input);
  if (fromUrl) {
    return {
      latitude: fromUrl.lat,
      longitude: fromUrl.lng,
      source: "google_maps_url",
    };
  }

  // 4. Attempt safe redirect resolution ONLY for known Google Maps short link hosts
  try {
    const parsedUrl = new URL(input);
    if (
      (parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:") &&
      SHORT_MAPS_HOSTS.has(parsedUrl.hostname.toLowerCase())
    ) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const resp = await fetch(parsedUrl.toString(), {
          method: "GET",
          redirect: "follow",
          signal: controller.signal,
          headers: { "User-Agent": "ElAmineShopStoreLocator/1.0" },
        });
        const resolvedCoords = extractCoordsFromText(resp.url);
        if (resolvedCoords) {
          return {
            latitude: resolvedCoords.lat,
            longitude: resolvedCoords.lng,
            source: "google_maps_url",
          };
        }
      } finally {
        clearTimeout(timer);
      }
    }
  } catch {
    // Not a URL or resolution failed — caller will prompt for manual coordinates
  }

  return null;
}
