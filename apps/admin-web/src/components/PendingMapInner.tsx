"use client";

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { BANDUNG_CENTER, MapFitBounds, MapInvalidator } from "./LeafletHelpers";
import type { PendingMapItem } from "@/types";

const pinIcon = L.divIcon({
  className: "",
  html: '<div class="map-pin"></div>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

interface Props {
  items: PendingMapItem[];
  onSelect?: (id: string) => void;
  mapKey?: string;
}

export default function PendingMapInner({ items, onSelect, mapKey }: Props) {
  const withCoords = items.filter((i) => i.latitude && i.longitude);
  const positions = withCoords.map(
    (i) => [Number(i.latitude), Number(i.longitude)] as [number, number],
  );
  const center = positions[0] ?? BANDUNG_CENTER;

  return (
    <div className="relative">
      <MapContainer
        key={mapKey ?? "pending-map"}
        center={center}
        zoom={12}
        className="z-0 w-full rounded-2xl border border-border"
        style={{ height: "420px", minHeight: "420px" }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapInvalidator />
        <MapFitBounds
          positions={positions}
          trigger={withCoords.map((i) => i.order_id).join(",")}
        />
        {withCoords.map((item) => (
          <Marker
            key={item.order_id}
            position={[Number(item.latitude), Number(item.longitude)]}
            icon={pinIcon}
            eventHandlers={{ click: () => onSelect?.(item.order_id) }}
          >
            <Popup>
              <div className="text-sm">
                <p className="font-semibold">{item.customer_name}</p>
                <p className="text-xs text-gray-600">{item.order_number}</p>
                <p className="mt-1">{item.qty_bottles} botol · {item.branch_name}</p>
                <p className="text-xs">{item.address}</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {withCoords.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl bg-white/70 p-4 text-center text-sm text-muted">
          {items.length > 0
            ? "Order ada, tapi belum ada koordinat GPS customer. Edit customer untuk set lokasi."
            : "Belum ada order pending/dikirim untuk tanggal ini."}
        </div>
      )}
    </div>
  );
}
