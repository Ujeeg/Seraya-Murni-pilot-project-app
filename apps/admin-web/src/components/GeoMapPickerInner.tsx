"use client";

import { useMapEvents, Marker } from "react-leaflet";
import L from "leaflet";

const pinIcon = L.divIcon({
  className: "",
  html: '<div class="map-pin"></div>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

interface ClickHandlerProps {
  onPick: (lat: number, lng: number) => void;
}

function ClickHandler({ onPick }: ClickHandlerProps) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

interface Props {
  latitude: number | null;
  longitude: number | null;
  onPick: (lat: number, lng: number) => void;
}

export default function GeoMapPickerInner({ latitude, longitude, onPick }: Props) {
  return (
    <>
      <ClickHandler onPick={onPick} />
      {latitude != null && longitude != null && (
        <Marker position={[latitude, longitude]} icon={pinIcon} />
      )}
    </>
  );
}

export const DEFAULT_CENTER: [number, number] = [-6.914744, 107.60981];
