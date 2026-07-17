"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import PaymentToggle from "@/components/PaymentToggle";
import { OrdersTableSkeleton } from "@/components/Skeleton";
import type { Branch, Courier, Order, PaginatedOrders, PaymentMethod, PaymentStatus } from "@/types";

const statusLabel: Record<string, string> = {
  pending: "Pending",
  assigned: "Assigned",
  shipped: "Dikirim",
  delivered: "Selesai",
  cancelled: "Batal",
};

export default function OrdersPage() {
  const router = useRouter();
  const params = useSearchParams();
  const unpaidOnly = params.get("unpaid_only") === "true";
  const branchCode = params.get("branch") ?? "";
  const shippingDate = params.get("date") ?? "";

  const [orders, setOrders] = useState<Order[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dateInput, setDateInput] = useState(shippingDate);

  useEffect(() => {
    const token = getToken();
    api<Branch[]>("/api/v1/branches", {}, token).then(setBranches);
    api<Courier[]>("/api/v1/couriers", {}, token).then(setCouriers);
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ page: "1", page_size: "50" });
    if (unpaidOnly) qs.set("unpaid_only", "true");
    if (branchCode) qs.set("branch_code", branchCode);
    if (shippingDate) qs.set("shipping_date", shippingDate);

    api<PaginatedOrders>(`/api/v1/orders?${qs}`, {}, getToken())
      .then((res) => {
        setOrders(res.items);
        setTotal(res.total);
      })
      .finally(() => setLoading(false));
  }, [unpaidOnly, branchCode, shippingDate]);

  function setFilter(key: string, value: string) {
    const qs = new URLSearchParams(params.toString());
    if (value) qs.set(key, value);
    else qs.delete(key);
    router.push(`/orders?${qs}`);
  }

  async function updatePayment(orderId: string, status: PaymentStatus, method?: PaymentMethod) {
    const updated = await api<Order>(
      `/api/v1/orders/${orderId}/payment`,
      {
        method: "PATCH",
        body: JSON.stringify({
          payment_status: status,
          payment_method: status === "lunas" ? method ?? "cash" : null,
        }),
      },
      getToken(),
    );
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
  }

  async function assignCourier(orderId: string, courierId: string) {
    const updated = await api<Order>(
      `/api/v1/orders/${orderId}/assign-courier`,
      {
        method: "PATCH",
        body: JSON.stringify({ courier_id: courierId || null }),
      },
      getToken(),
    );
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
  }

  const totalRevenue = orders.reduce((s, o) => s + Number(o.total_price), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-primary-dark">Daftar Order</h1>
          <p className="text-sm text-muted">
            {total} order · Rp {totalRevenue.toLocaleString("id-ID")}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/pending-map" className="btn-secondary">Pending Map</Link>
          <Link href="/orders/new" className="btn-primary">+ Order Baru</Link>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="text-xs text-muted">Tanggal kirim</label>
          <div className="mt-1 flex gap-2">
            <input type="date" className="input-field" value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
            <button onClick={() => setFilter("date", dateInput)} className="btn-secondary">Filter</button>
            {shippingDate && (
              <button onClick={() => { setDateInput(""); setFilter("date", ""); }} className="text-xs text-muted underline self-center">
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/orders" className={`btn-secondary !py-1.5 !text-xs ${!unpaidOnly && !branchCode ? "!bg-accent" : ""}`}>Semua</Link>
        <Link href="/orders?unpaid_only=true" className={`btn-secondary !py-1.5 !text-xs ${unpaidOnly ? "!bg-accent" : ""}`}>Belum Bayar</Link>
        {branches.map((b) => (
          <Link
            key={b.id}
            href={`/orders?branch=${b.code}${shippingDate ? `&date=${shippingDate}` : ""}`}
            className={`btn-secondary !py-1.5 !text-xs ${branchCode === b.code ? "!bg-accent" : ""}`}
          >
            {b.name}
          </Link>
        ))}
      </div>

      {loading ? (
        <OrdersTableSkeleton />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[1050px] text-sm">
            <thead>
              <tr className="border-b border-border bg-accent/30 text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3">No. Order</th>
                <th className="px-4 py-3">Tgl Kirim</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Cabang</th>
                <th className="px-4 py-3">Kurir</th>
                <th className="px-4 py-3">Botol</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Pembayaran</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const branchCouriers = couriers.filter((c) => c.branch_id === o.branch_id);
                return (
                  <tr key={o.id} className="border-b border-border/50 hover:bg-accent/10">
                    <td className="px-4 py-3 font-medium">{o.order_number ?? "-"}</td>
                    <td className="px-4 py-3">{o.shipping_date ?? "-"}</td>
                    <td className="px-4 py-3">{o.customer?.name ?? "-"}</td>
                    <td className="px-4 py-3">{o.branch?.name ?? "-"}</td>
                    <td className="px-4 py-3">
                      <select
                        className="input-field !max-w-[140px] !py-1.5 !text-xs"
                        value={o.courier_id ?? ""}
                        onChange={(e) => assignCourier(o.id, e.target.value)}
                      >
                        <option value="">— Belum assign —</option>
                        {branchCouriers.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">{o.qty_bottles}</td>
                    <td className="px-4 py-3 font-medium">Rp {Number(o.total_price).toLocaleString("id-ID")}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-accent px-2 py-0.5 text-xs">
                        {statusLabel[o.delivery_status] ?? o.delivery_status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <PaymentToggle
                        status={o.payment_status}
                        method={o.payment_method}
                        onChange={(status, method) => updatePayment(o.id, status, method)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
