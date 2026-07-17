"use client";

import dynamic from "next/dynamic";
import type { Customer } from "@/types";

const GeoMapPicker = dynamic(() => import("./GeoMapPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[200px] items-center justify-center rounded-xl border border-border bg-accent/30 text-sm text-muted">
      Memuat peta...
    </div>
  ),
});

interface Props {
  customer: Customer | null;
}

export default function CustomerLocationMap({ customer }: Props) {
  if (!customer) return null;

  const lat = customer.latitude ? Number(customer.latitude) : null;
  const lng = customer.longitude ? Number(customer.longitude) : null;

  if (lat == null || lng == null) {
    return (
      <p className="text-xs text-muted">
        Belum ada koordinat GPS. Edit customer untuk set lokasi.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <GeoMapPicker latitude={lat} longitude={lng} onPick={() => {}} height="160px" />
      {customer.gmaps_link && (
        <a href={customer.gmaps_link} target="_blank" rel="noreferrer" className="text-xs text-primary underline">
          Buka di Google Maps
        </a>
      )}
    </div>
  );
}
