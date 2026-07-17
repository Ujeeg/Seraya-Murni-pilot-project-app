"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import PendingMapView from "@/components/PendingMapView";
import type { Branch, Courier, PendingMapItem } from "@/types";

export default function PendingMapPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [branchCode, setBranchCode] = useState("");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [items, setItems] = useState<PendingMapItem[]>([]);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    const qs = new URLSearchParams({ shipping_date: date });
    if (branchCode) qs.set("branch_code", branchCode);
    api<PendingMapItem[]>(`/api/v1/orders/pending-map?${qs}`, {}, getToken())
      .then(setItems)
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    api<Branch[]>("/api/v1/branches", {}, getToken()).then(setBranches);
    api<Courier[]>("/api/v1/couriers", {}, getToken()).then(setCouriers);
  }, []);

  useEffect(() => {
    load();
  }, [date, branchCode]);

  async function assignCourier(orderId: string, courierId: string) {
    await api(
      `/api/v1/orders/${orderId}/assign-courier`,
      {
        method: "PATCH",
        body: JSON.stringify({ courier_id: courierId || null }),
      },
      getToken(),
    );
    load();
  }

  const withCoords = items.filter((i) => i.latitude && i.longitude);
  const selected = items.find((i) => i.order_id === selectedId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-primary-dark">Pending Map</h1>
        <p className="text-sm text-muted">
          {items.length} order pending · {withCoords.length} dengan koordinat di peta
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="pending-map-date" className="text-xs text-muted">Tanggal kirim</label>
          <input
            id="pending-map-date"
            type="date"
            className="input-field mt-1"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter cabang">
          <button
            type="button"
            onClick={() => setBranchCode("")}
            className={`btn-secondary !py-1.5 !text-xs ${!branchCode ? "!bg-accent" : ""}`}
            aria-pressed={!branchCode}
          >
            Semua
          </button>
          {branches.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setBranchCode(b.code)}
              className={`btn-secondary !py-1.5 !text-xs ${branchCode === b.code ? "!bg-accent" : ""}`}
              aria-pressed={branchCode === b.code}
            >
              {b.name}
            </button>
          ))}
        </div>
      </div>

      <div className="relative" aria-busy={loading}>
        {loading && (
          <div
            className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/60 text-sm text-muted"
            aria-live="polite"
          >
            Memuat...
          </div>
        )}
        <div className="grid gap-6 xl:grid-cols-5">
          <div className="xl:col-span-3">
            <PendingMapView
              items={items}
              onSelect={setSelectedId}
              mapKey={`${date}-${branchCode}`}
            />
          </div>
          <div className="space-y-3 xl:col-span-2">
            {items.length === 0 && !loading && (
              <div className="card p-4 text-sm text-muted">
                Tidak ada order pending untuk tanggal {date}.
                {date !== today && (
                  <button
                    type="button"
                    onClick={() => setDate(today)}
                    className="mt-2 block text-primary underline"
                  >
                    Kembali ke hari ini
                  </button>
                )}
              </div>
            )}
            {items.map((item) => (
              <div
                key={item.order_id}
                className={`card p-4 transition ${selectedId === item.order_id ? "ring-2 ring-primary" : ""}`}
              >
                <button
                  type="button"
                  className="w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50 focus-visible:ring-offset-2 focus-visible:ring-offset-card rounded-lg"
                  onClick={() => setSelectedId(item.order_id)}
                  aria-pressed={selectedId === item.order_id}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{item.customer_name}</p>
                      <p className="text-xs text-muted">{item.order_number} · {item.branch_name}</p>
                    </div>
                    <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium">{item.qty_bottles} botol</span>
                  </div>
                  <p className="mt-2 text-xs text-muted line-clamp-2">{item.address}</p>
                </button>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {(item.gmaps_link || item.latitude) && (
                    <a
                      href={item.gmaps_link ?? `https://maps.google.com/?q=${item.latitude},${item.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary !px-2 !py-1 !text-xs"
                    >
                      <MapPin className="mr-1 inline h-3 w-3" aria-hidden />
                      Maps
                    </a>
                  )}
                  <label htmlFor={`courier-${item.order_id}`} className="sr-only">
                    Assign kurir untuk {item.customer_name}
                  </label>
                  <select
                    id={`courier-${item.order_id}`}
                    className="min-h-9 rounded-lg border border-border px-2 py-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50"
                    value=""
                    onChange={(e) => assignCourier(item.order_id, e.target.value)}
                  >
                    <option value="">{item.courier_name ? `Kurir: ${item.courier_name}` : "Assign kurir..."}</option>
                    {couriers
                      .filter((c) => !branchCode || c.branch?.code === branchCode)
                      .map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selected && (
        <div className="card p-4 text-sm">
          <p className="font-semibold">Dipilih: {selected.customer_name}</p>
          <p className="text-muted">{selected.address}</p>
        </div>
      )}

      <Link href="/orders" className="text-sm text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50 focus-visible:ring-offset-2 rounded">
        ← Kembali ke daftar order
      </Link>
    </div>
  );
}
