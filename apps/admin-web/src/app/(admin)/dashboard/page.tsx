"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Milk, TrendingUp, AlertCircle, Users } from "lucide-react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import DashboardCharts from "@/components/DashboardCharts";
import { DashboardSkeleton } from "@/components/Skeleton";
import { brand } from "@/lib/brand";
import type { DashboardSummary } from "@/types";

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  accent?: string;
}) {
  return (
    <div className="card flex items-start gap-4 p-5">
      <div className={`rounded-xl p-2.5 ${accent ?? "bg-accent"}`}>
        <Icon className="h-5 w-5 text-primary-dark" />
      </div>
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="font-display text-2xl font-bold text-primary-dark">{value}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    setData(null);
    api<DashboardSummary>(`/api/v1/dashboard/summary?shipping_date=${date}`, {}, getToken())
      .then(setData)
      .catch(() => {
        setError(
          "Tidak bisa menghubungi API backend. Pastikan server API jalan di http://localhost:8000",
        );
      });
  }, [date]);

  if (error) {
    return (
      <div className="alert-error space-y-2" role="alert">
        <p className="font-medium">{error}</p>
        <p className="text-sm">
          Jalankan: <code className="rounded bg-white/50 px-1">cd backend</code> lalu{" "}
          <code className="rounded bg-white/50 px-1">python -m uvicorn app.main:app --reload --port 8000</code>
        </p>
      </div>
    );
  }

  if (!data) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div
        className="card relative overflow-hidden p-6"
        style={{
          backgroundImage: `linear-gradient(135deg, ${brand.colors.primaryDark} 0%, ${brand.colors.primary} 55%, ${brand.colors.terracotta} 100%)`,
        }}
      >
        <div className="relative z-10 text-white">
          <p className="text-sm text-white/70">{brand.tagline}</p>
          <h1 className="font-display text-2xl font-bold">Dashboard Operasional</h1>
          <p className="mt-1 text-sm text-white/80">Susu murni pasteurisasi — delivery Bandung & sekitarnya</p>
        </div>
        <Milk className="absolute -right-4 -top-4 h-32 w-32 text-white/10" />
        <div className="relative z-10 mt-4">
          <label htmlFor="dashboard-date" className="text-xs text-white/70">Tanggal kirim</label>
          <input
            id="dashboard-date"
            type="date"
            className="mt-1 rounded-xl border-0 bg-white/15 px-3 py-2 text-sm text-white backdrop-blur focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Order" value={data.total_orders} icon={TrendingUp} />
        <StatCard label="Total Botol" value={data.total_bottles} icon={Milk} accent="bg-accent-warm" />
        <StatCard label="Belum Bayar" value={data.unpaid_orders} icon={AlertCircle} accent="bg-terracotta/15" />
        <StatCard label="Customer" value={data.total_customers} icon={Users} />
      </div>

      <DashboardCharts
        branches={data.branches}
        totalOrders={data.total_orders}
        totalBottles={data.total_bottles}
      />

      <div className="flex flex-wrap gap-3">
        <Link href="/orders/new" className="btn-primary">+ Input Order</Link>
        <Link href="/pending-map" className="btn-secondary">Pending Map</Link>
        <Link href="/orders?unpaid_only=true" className="btn-secondary">Belum Bayar</Link>
      </div>
    </div>
  );
}
