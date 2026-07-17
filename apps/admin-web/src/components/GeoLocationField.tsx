"use client";

import { useState } from "react";
import { MapPin, Search } from "lucide-react";
import { geocodeAddress } from "@/lib/geo";
import GeoMapPicker from "./GeoMapPicker";
import type { GeocodeResult } from "@/types";

export interface GeoValue {
  latitude: number | null;
  longitude: number | null;
  gmaps_link: string;
}

interface Props {
  address: string;
  onAddressChange: (address: string) => void;
  value: GeoValue;
  onChange: (value: GeoValue) => void;
  mapHeight?: string;
}

export default function GeoLocationField({
  address,
  onAddressChange,
  value,
  onChange,
  mapHeight = "260px",
}: Props) {
  const [geoResults, setGeoResults] = useState<GeocodeResult[]>([]);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState("");

  async function handleGeocode() {
    if (!address || address.length < 5) {
      setGeoError("Isi alamat minimal 5 karakter");
      return;
    }
    setGeoError("");
    setGeoLoading(true);
    try {
      const results = await geocodeAddress(`${address}, Indonesia`);
      setGeoResults(results);
      if (results[0]) {
        const r = results[0];
        onChange({
          latitude: r.latitude,
          longitude: r.longitude,
          gmaps_link: r.gmaps_link,
        });
      } else {
        setGeoError("Lokasi tidak ditemukan. Coba klik peta.");
      }
    } catch {
      setGeoError("Gagal mencari lokasi. Coba lagi atau klik peta.");
    } finally {
      setGeoLoading(false);
    }
  }

  function pickResult(r: GeocodeResult) {
    onChange({
      latitude: r.latitude,
      longitude: r.longitude,
      gmaps_link: r.gmaps_link,
    });
    setGeoResults([]);
  }

  function handleMapPick(lat: number, lng: number) {
    onChange({
      latitude: lat,
      longitude: lng,
      gmaps_link: `https://www.google.com/maps?q=${lat},${lng}`,
    });
    setGeoResults([]);
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          className="input-field flex-1"
          placeholder="Alamat lengkap"
          value={address}
          onChange={(e) => onAddressChange(e.target.value)}
          required
        />
        <button
          type="button"
          onClick={handleGeocode}
          disabled={geoLoading}
          className="btn-secondary flex shrink-0 items-center gap-1 whitespace-nowrap"
        >
          <Search className="h-4 w-4" />
          {geoLoading ? "Mencari..." : "Cari GPS"}
        </button>
      </div>

      {geoResults.length > 0 && (
        <ul className="max-h-36 overflow-y-auto rounded-xl border border-border bg-white text-sm shadow-sm">
          {geoResults.map((r, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => pickResult(r)}
                className="w-full px-3 py-2.5 text-left hover:bg-accent"
              >
                {r.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {value.latitude != null && value.longitude != null && (
        <p className="flex flex-wrap items-center gap-1 text-xs text-muted">
          <MapPin className="h-3 w-3" />
          {value.latitude.toFixed(6)}, {value.longitude.toFixed(6)}
          {value.gmaps_link && (
            <a href={value.gmaps_link} target="_blank" rel="noreferrer" className="text-primary underline">
              Buka Google Maps
            </a>
          )}
        </p>
      )}

      <GeoMapPicker
        latitude={value.latitude}
        longitude={value.longitude}
        onPick={handleMapPick}
        height={mapHeight}
      />

      {geoError && <p className="text-sm text-danger">{geoError}</p>}
    </div>
  );
}
