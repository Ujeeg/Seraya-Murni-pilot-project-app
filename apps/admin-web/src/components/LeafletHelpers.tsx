"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import type { LatLngExpression } from "leaflet";

export function MapInvalidator() {
  const map = useMap();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [map]);

  return null;
}

interface FitBoundsProps {
  positions: LatLngExpression[];
  trigger: string;
}

export function MapFitBounds({ positions, trigger }: FitBoundsProps) {
  const map = useMap();

  useEffect(() => {
    if (positions.length === 0) return;
    if (positions.length === 1) {
      map.setView(positions[0], 14);
      return;
    }
    const bounds = L.latLngBounds(positions);
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
  }, [map, trigger, positions]);

  return null;
}

export const BANDUNG_CENTER: [number, number] = [-6.914744, 107.60981];
