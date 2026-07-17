"use client";

import dynamic from "next/dynamic";
import type { PendingMapItem } from "@/types";

const MapInner = dynamic(() => import("./PendingMapInner"), {
  ssr: false,
  loading: () => (
    <div
      className="flex w-full items-center justify-center rounded-2xl border border-border bg-accent/30 text-sm text-muted"
      style={{ height: "420px" }}
    >
      Memuat peta...
    </div>
  ),
});

interface Props {
  items: PendingMapItem[];
  onSelect?: (id: string) => void;
  mapKey?: string;
}

export default function PendingMapView({ items, onSelect, mapKey }: Props) {
  return <MapInner items={items} onSelect={onSelect} mapKey={mapKey} />;
}
