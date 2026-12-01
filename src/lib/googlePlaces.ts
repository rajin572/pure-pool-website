/**
 * Google Places API (New) over plain `fetch` (browser calls with the public key).
 * Used by the onboarding address field. Every helper fails soft: with no key, or on any
 * network/API error, it returns an empty result so the plain inputs keep working.
 */
import { mapsApiKey } from "@/helpers/config/envConfig";

const BASE = "https://places.googleapis.com/v1";

/** Pure Pool works in Madrid: suggestions are limited to Spain and biased to the Madrid area. */
const MADRID_BIAS = {
  circle: { center: { latitude: 40.4168, longitude: -3.7038 }, radius: 50000 },
};

export interface IPlaceSuggestion {
  placeId: string;
  /** Full text, e.g. "Calle de Alcalá 10, Madrid, Spain". */
  text: string;
  main: string;
  secondary: string;
}

export interface IPlaceDetails {
  address: string;
  postalCode: string;
  city: string;
  lat: number;
  lng: number;
}

export const placesEnabled = () => Boolean(mapsApiKey());

export const newPlacesSessionToken = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

interface IAutocompleteResponse {
  suggestions?: Array<{
    placePrediction?: {
      placeId: string;
      text?: { text: string };
      structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } };
    };
  }>;
}

export async function searchPlaces(
  input: string,
  sessionToken: string,
  signal?: AbortSignal,
): Promise<IPlaceSuggestion[]> {
  const key = mapsApiKey();
  if (!key || !input.trim()) return [];
  try {
    const res = await fetch(`${BASE}/places:autocomplete`, {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key },
      body: JSON.stringify({
        input,
        sessionToken,
        includedRegionCodes: ["es"],
        locationBias: MADRID_BIAS,
        languageCode: "es",
      }),
    });
    if (!res.ok) return [];
    const body = (await res.json()) as IAutocompleteResponse;
    return (body.suggestions ?? []).flatMap((s) => {
      const p = s.placePrediction;
      if (!p?.placeId) return [];
      const text = p.text?.text ?? "";
      return [
        {
          placeId: p.placeId,
          text,
          main: p.structuredFormat?.mainText?.text ?? text,
          secondary: p.structuredFormat?.secondaryText?.text ?? "",
        },
      ];
    });
  } catch {
    return [];
  }
}

interface IPlaceResponse {
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  addressComponents?: Array<{ longText: string; types: string[] }>;
}

export async function getPlaceDetails(
  placeId: string,
  sessionToken: string,
  fallbackAddress: string,
): Promise<IPlaceDetails | null> {
  const key = mapsApiKey();
  if (!key) return null;
  try {
    const res = await fetch(
      `${BASE}/places/${encodeURIComponent(placeId)}?sessionToken=${encodeURIComponent(sessionToken)}&languageCode=es`,
      { headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "location,addressComponents,formattedAddress" } },
    );
    if (!res.ok) return null;
    const place = (await res.json()) as IPlaceResponse;
    if (!place.location) return null;

    const part = (...types: string[]) =>
      place.addressComponents?.find((c) => types.some((t) => c.types.includes(t)))?.longText ?? "";
    const route = part("route");
    const number = part("street_number");
    // Spanish order: street, then number. Without a street, fall back to the first line Google gave.
    const street = route ? [route, number].filter(Boolean).join(" ") : "";
    return {
      address: street || place.formattedAddress?.split(",")[0]?.trim() || fallbackAddress,
      postalCode: part("postal_code"),
      city: part("locality", "postal_town", "administrative_area_level_3", "administrative_area_level_2"),
      lat: place.location.latitude,
      lng: place.location.longitude,
    };
  } catch {
    return null;
  }
}
