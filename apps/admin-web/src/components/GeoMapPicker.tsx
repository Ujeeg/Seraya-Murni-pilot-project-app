"use client";

import dynamic from "next/dynamic";

const GeoMapPickerMap = dynamic(() => import("./GeoMapPickerMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[240px] items-center justify-center rounded-xl border border-border bg-accent/30 text-sm text-muted">
      Memuat peta...
    </div>
  ),
});

interface Props {
  latitude: number | null;
  longitude: number | null;
  onPick: (lat: number, lng: number) => void;
  height?: string;
}

export default function GeoMapPicker(props: Props) {
  return <GeoMapPickerMap {...props} />;
}
