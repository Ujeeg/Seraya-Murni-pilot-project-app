"use client";



import { useEffect, useState } from "react";

import Link from "next/link";

import { useRouter, useSearchParams } from "next/navigation";

import { api } from "@/lib/api";

import { getToken } from "@/lib/auth";

import Pagination from "@/components/Pagination";

import PaymentToggle from "@/components/PaymentToggle";

import { OrdersTableSkeleton } from "@/components/Skeleton";

import type { Branch, Courier, Order, PaginatedOrders, PaymentMethod, PaymentStatus } from "@/types";
import type { DeliveryStatus } from "@/types";
import { DELIVERY_STATUS_OPTIONS, normalizeDeliveryStatus } from "@/lib/delivery";

const PAGE_SIZE = 20;



export default function OrdersPage() {

  const router = useRouter();

  const params = useSearchParams();

  const unpaidOnly = params.get("unpaid_only") === "true";

  const branchCode = params.get("branch") ?? "";

  const shippingDate = params.get("date") ?? "";

  const page = Math.max(1, parseInt(params.get("page") ?? "1", 10) || 1);



  const [orders, setOrders] = useState<Order[]>([]);

  const [branches, setBranches] = useState<Branch[]>([]);

  const [couriers, setCouriers] = useState<Courier[]>([]);

  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);

  const [dateInput, setDateInput] = useState(shippingDate);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [bulkCourierId, setBulkCourierId] = useState("");

  const [bulkLoading, setBulkLoading] = useState(false);



  useEffect(() => {

    const token = getToken();

    api<Branch[]>("/api/v1/branches", {}, token).then(setBranches);

    api<Courier[]>("/api/v1/couriers", {}, token).then(setCouriers);

  }, []);



  useEffect(() => {

    setLoading(true);

    setSelectedIds(new Set());

    const qs = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) });

    if (unpaidOnly) qs.set("unpaid_only", "true");

    if (branchCode) qs.set("branch_code", branchCode);

    if (shippingDate) qs.set("shipping_date", shippingDate);



    api<PaginatedOrders>(`/api/v1/orders?${qs}`, {}, getToken())

      .then((res) => {

        setOrders(res.items);

        setTotal(res.total);

      })

      .finally(() => setLoading(false));

  }, [unpaidOnly, branchCode, shippingDate, page]);



  function setFilter(key: string, value: string) {

    const qs = new URLSearchParams(params.toString());

    if (value) qs.set(key, value);

    else qs.delete(key);

    qs.delete("page");

    router.push(`/orders?${qs}`);

  }



  function setPage(newPage: number) {

    const qs = new URLSearchParams(params.toString());

    if (newPage <= 1) qs.delete("page");

    else qs.set("page", String(newPage));

    router.push(`/orders?${qs}`);

  }



  function toggleRow(id: string) {

    setSelectedIds((prev) => {

      const next = new Set(prev);

      if (next.has(id)) next.delete(id);

      else next.add(id);

      return next;

    });

  }



  const allPageSelected = orders.length > 0 && orders.every((o) => selectedIds.has(o.id));



  function toggleAllOnPage() {

    if (allPageSelected) {

      setSelectedIds((prev) => {

        const next = new Set(prev);

        orders.forEach((o) => next.delete(o.id));

        return next;

      });

    } else {

      setSelectedIds((prev) => {

        const next = new Set(prev);

        orders.forEach((o) => next.add(o.id));

        return next;

      });

    }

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



  async function updateDeliveryStatus(orderId: string, deliveryStatus: DeliveryStatus) {

    const updated = await api<Order>(

      `/api/v1/orders/${orderId}/status`,

      {

        method: "PATCH",

        body: JSON.stringify({ delivery_status: deliveryStatus }),

      },

      getToken(),

    );

    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));

  }



  async function bulkAssignCourier() {

    if (!bulkCourierId || selectedIds.size === 0) return;

    setBulkLoading(true);

    try {

      const results = await Promise.all(

        [...selectedIds].map((id) =>

          api<Order>(

            `/api/v1/orders/${id}/assign-courier`,

            { method: "PATCH", body: JSON.stringify({ courier_id: bulkCourierId }) },

            getToken(),

          ),

        ),

      );

      const updated = new Map(results.map((o) => [o.id, o]));

      setOrders((prev) => prev.map((o) => updated.get(o.id) ?? o));

      setSelectedIds(new Set());

      setBulkCourierId("");

    } finally {

      setBulkLoading(false);

    }

  }



  async function bulkMarkPaid() {

    if (selectedIds.size === 0) return;

    setBulkLoading(true);

    try {

      const results = await Promise.all(

        [...selectedIds].map((id) =>

          api<Order>(

            `/api/v1/orders/${id}/payment`,

            {

              method: "PATCH",

              body: JSON.stringify({ payment_status: "lunas", payment_method: "cash" }),

            },

            getToken(),

          ),

        ),

      );

      const updated = new Map(results.map((o) => [o.id, o]));

      setOrders((prev) => prev.map((o) => updated.get(o.id) ?? o));

      setSelectedIds(new Set());

    } finally {

      setBulkLoading(false);

    }

  }



  const pageRevenue = orders.reduce((s, o) => s + Number(o.total_price), 0);

  const bulkCouriers = branchCode

    ? couriers.filter((c) => c.branch?.code === branchCode)

    : couriers;



  return (

    <div className="orders-page">

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <h1 className="font-display text-2xl font-bold text-primary-dark">Daftar Order</h1>

          <p className="text-sm text-muted">

            {total} order total

            {!loading && orders.length > 0 && (

              <> · Rp {pageRevenue.toLocaleString("id-ID")} di halaman ini</>

            )}

          </p>

        </div>

        <div className="flex gap-2">

          <Link href="/pending-map" className="btn-secondary">Pending Map</Link>

          <Link href="/orders/new" className="btn-primary">+ Order Baru</Link>

        </div>

      </div>



      <div className="flex flex-wrap items-end gap-3">

        <div>

          <label htmlFor="orders-date" className="text-xs text-muted">Tanggal kirim</label>

          <div className="mt-1 flex gap-2">

            <input

              id="orders-date"

              type="date"

              className="input-field"

              value={dateInput}

              onChange={(e) => setDateInput(e.target.value)}

            />

            <button type="button" onClick={() => setFilter("date", dateInput)} className="btn-secondary">

              Filter

            </button>

            {shippingDate && (

              <button

                type="button"

                onClick={() => { setDateInput(""); setFilter("date", ""); }}

                className="self-center rounded text-xs text-muted underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50"

              >

                Reset

              </button>

            )}

          </div>

        </div>

      </div>



      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter order">

        <Link

          href="/orders"

          aria-current={!unpaidOnly && !branchCode ? "page" : undefined}

          className={`btn-secondary !py-1.5 !text-xs ${!unpaidOnly && !branchCode ? "!bg-accent" : ""}`}

        >

          Semua

        </Link>

        <Link

          href="/orders?unpaid_only=true"

          aria-current={unpaidOnly ? "page" : undefined}

          className={`btn-secondary !py-1.5 !text-xs ${unpaidOnly ? "!bg-accent" : ""}`}

        >

          Belum Bayar

        </Link>

        {branches.map((b) => (

          <Link

            key={b.id}

            href={`/orders?branch=${b.code}${shippingDate ? `&date=${shippingDate}` : ""}`}

            aria-current={branchCode === b.code ? "page" : undefined}

            className={`btn-secondary !py-1.5 !text-xs ${branchCode === b.code ? "!bg-accent" : ""}`}

          >

            {b.name}

          </Link>

        ))}

      </div>



      {selectedIds.size > 0 && (

        <div

          className="card flex flex-wrap items-center gap-3 border-terracotta/30 bg-terracotta/5 p-4"

          role="region"

          aria-label="Aksi bulk"

        >

          <span className="text-sm font-medium text-primary-dark">

            {selectedIds.size} order dipilih

          </span>

          <div className="flex flex-wrap items-center gap-2">

            <label htmlFor="bulk-courier" className="sr-only">Kurir bulk</label>

            <select

              id="bulk-courier"

              className="input-field !w-auto !py-1.5 !text-xs"

              value={bulkCourierId}

              onChange={(e) => setBulkCourierId(e.target.value)}

            >

              <option value="">Assign kurir...</option>

              {bulkCouriers.map((c) => (

                <option key={c.id} value={c.id}>{c.name}</option>

              ))}

            </select>

            <button

              type="button"

              disabled={!bulkCourierId || bulkLoading}

              onClick={bulkAssignCourier}

              className="btn-secondary !py-1.5 !text-xs disabled:opacity-50"

            >

              Assign

            </button>

            <button

              type="button"

              disabled={bulkLoading}

              onClick={bulkMarkPaid}

              className="btn-primary !py-1.5 !text-xs disabled:opacity-50"

            >

              Tandai Lunas (Cash)

            </button>

            <button

              type="button"

              onClick={() => setSelectedIds(new Set())}

              className="text-xs text-muted underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50"

            >

              Batal pilih

            </button>

          </div>

        </div>

      )}

      <div aria-live="polite" aria-busy={loading}>

        {loading ? (

          <div className="orders-table-panel card p-4">

            <OrdersTableSkeleton />

          </div>

        ) : orders.length === 0 ? (

          <div className="card p-8 text-center text-muted">

            <p>Belum ada order.</p>

            <Link href="/orders/new" className="btn-primary mt-4 inline-block">Buat Order Pertama</Link>

          </div>

        ) : (

          <>

            <div className="orders-table-panel card">

              <table className="w-full min-w-[1100px] text-sm">

                <thead>

                  <tr className="border-b border-border bg-accent/30 text-left text-xs uppercase tracking-wide text-muted">

                    <th className="px-4 py-3 w-10">

                      <input

                        type="checkbox"

                        className="h-4 w-4 rounded border-border accent-terracotta"

                        checked={allPageSelected}

                        onChange={toggleAllOnPage}

                        aria-label="Pilih semua di halaman ini"

                      />

                    </th>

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

                    const selected = selectedIds.has(o.id);

                    return (

                      <tr

                        key={o.id}

                        className={`border-b border-border/50 hover:bg-accent/10 ${selected ? "bg-terracotta/5" : ""}`}

                      >

                        <td className="px-4 py-3">

                          <input

                            type="checkbox"

                            className="h-4 w-4 rounded border-border accent-terracotta"

                            checked={selected}

                            onChange={() => toggleRow(o.id)}

                            aria-label={`Pilih order ${o.order_number ?? o.id}`}

                          />

                        </td>

                        <td className="px-4 py-3 font-medium">{o.order_number ?? "-"}</td>

                        <td className="px-4 py-3">{o.shipping_date ?? "-"}</td>

                        <td className="px-4 py-3">{o.customer?.name ?? "-"}</td>

                        <td className="px-4 py-3">{o.branch?.name ?? "-"}</td>

                        <td className="px-4 py-3">

                          <label htmlFor={`courier-${o.id}`} className="sr-only">

                            Kurir untuk {o.order_number ?? "order"}

                          </label>

                          <select

                            id={`courier-${o.id}`}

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

                          <label htmlFor={`status-${o.id}`} className="sr-only">

                            Status pengiriman {o.order_number ?? "order"}

                          </label>

                          <select

                            id={`status-${o.id}`}

                            className="input-field !max-w-[120px] !py-1.5 !text-xs"

                            value={normalizeDeliveryStatus(o.delivery_status)}

                            onChange={(e) => updateDeliveryStatus(o.id, e.target.value as DeliveryStatus)}

                          >

                            {DELIVERY_STATUS_OPTIONS.map(({ value, label }) => (

                              <option key={value} value={value}>{label}</option>

                            ))}

                          </select>

                        </td>

                        <td className="px-4 py-3">

                          <PaymentToggle

                            status={o.payment_status}

                            method={o.payment_method}

                            orderId={o.id}

                            orderLabel={o.order_number ?? undefined}

                            onChange={(status, method) => updatePayment(o.id, status, method)}

                          />

                        </td>

                      </tr>

                    );

                  })}

                </tbody>

              </table>

            </div>

            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />

          </>

        )}

      </div>

    </div>

  );

}

