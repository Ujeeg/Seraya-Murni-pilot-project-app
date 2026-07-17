import { api } from "./api";
import { getToken } from "./auth";
import type { GeocodeResult } from "@/types";

export async function geocodeAddress(query: string): Promise<GeocodeResult[]> {
  const qs = new URLSearchParams({ q: query });
  return api<GeocodeResult[]>(`/api/v1/geo/geocode?${qs}`, {}, getToken());
}

export async function reverseGeocode(lat: number, lon: number): Promise<GeocodeResult> {
  const qs = new URLSearchParams({ lat: String(lat), lon: String(lon) });
  return api<GeocodeResult>(`/api/v1/geo/reverse?${qs}`, {}, getToken());
}
