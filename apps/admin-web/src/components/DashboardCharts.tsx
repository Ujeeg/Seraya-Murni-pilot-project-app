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
        <p className="mb-4 text-xs text-muted">Order & botol terjual (tanggal dipilih)</p>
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
        <p className="mb-4 text-xs text-muted">Bandung · KBP · Karawang</p>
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
