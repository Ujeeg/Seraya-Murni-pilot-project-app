"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BranchChartItem } from "@/types";
import { brand } from "@/lib/brand";

const C = brand.colors;

interface Props {
  branches: BranchChartItem[];
  totalOrders: number;
  totalBottles: number;
}

export default function DashboardCharts({ branches, totalOrders, totalBottles }: Props) {
  const chartData = branches.map((b) => ({
    name: b.branch_name,
    order: b.order_count,
    botol: b.bottle_count,
  }));

  const overallData = [
    { name: "Total", order: totalOrders, botol: totalBottles },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5">
        <h2 className="font-display text-lg font-semibold text-primary-dark">Total Keseluruhan</h2>
        <p className="mb-2 text-xs text-muted">Order & botol terjual (tanggal dipilih)</p>
        <dl className="mb-4 flex flex-wrap gap-x-6 gap-y-1 text-sm" aria-label="Ringkasan total">
          <div className="flex items-baseline gap-2">
            <dt className="text-muted">Order</dt>
            <dd className="font-semibold text-terracotta tabular-nums">{totalOrders.toLocaleString("id-ID")}</dd>
          </div>
          <div className="flex items-baseline gap-2">
            <dt className="text-muted">Botol</dt>
            <dd className="font-semibold text-primary-light tabular-nums">{totalBottles.toLocaleString("id-ID")}</dd>
          </div>
        </dl>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={overallData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: `1px solid ${C.border}` }}
              formatter={(value, name) => [value, name === "order" ? "Order" : "Botol"]}
            />
            <Legend formatter={(v) => (v === "order" ? "Order" : "Botol")} />
            <Bar dataKey="order" fill={C.terracotta} radius={[6, 6, 0, 0]} />
            <Bar dataKey="botol" fill={C.primaryLight} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card p-5">
        <h2 className="font-display text-lg font-semibold text-primary-dark">Per Cabang</h2>
        <p className="mb-2 text-xs text-muted">Bandung · KBP · Karawang</p>
        <ul className="mb-4 space-y-1 text-sm" aria-label="Ringkasan per cabang">
          {chartData.map((row) => (
            <li key={row.name} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
              <span className="font-medium text-primary-dark">{row.name}</span>
              <span className="text-muted">
                <span className="text-terracotta tabular-nums">{row.order.toLocaleString("id-ID")}</span>
                {" order · "}
                <span className="text-primary tabular-nums">{row.botol.toLocaleString("id-ID")}</span>
                {" botol"}
              </span>
            </li>
          ))}
        </ul>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: `1px solid ${C.border}` }}
              formatter={(value, name) => [value, name === "order" ? "Order" : "Botol"]}
            />
            <Legend formatter={(v) => (v === "order" ? "Order" : "Botol")} />
            <Bar dataKey="order" fill={C.terracotta} radius={[6, 6, 0, 0]} />
            <Bar dataKey="botol" fill={C.primary} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
