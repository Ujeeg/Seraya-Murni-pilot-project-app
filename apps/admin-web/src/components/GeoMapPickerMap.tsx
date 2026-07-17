"use client";

import { MapContainer, TileLayer } from "react-leaflet";
import GeoMapPickerInner, { DEFAULT_CENTER } from "./GeoMapPickerInner";

interface Props {
  latitude: number | null;
  longitude: number | null;
  onPick: (lat: number, lng: number) => void;
  height?: string;
}

export default function GeoMapPickerMap({
  latitude,
  longitude,
  onPick,
  height = "240px",
}: Props) {
  const center: [number, number] =
    latitude != null && longitude != null ? [latitude, longitude] : DEFAULT_CENTER;

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted">Klik peta untuk set lokasi GPS</p>
      <MapContainer
        center={center}
        zoom={14}
        className="w-full rounded-xl border border-border"
        style={{ height }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <GeoMapPickerInner latitude={latitude} longitude={longitude} onPick={onPick} />
      </MapContainer>
    </div>
  );
}
