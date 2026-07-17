"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator, Minus, Plus, RotateCcw } from "lucide-react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import CustomerSearch from "@/components/CustomerSearch";
import type { Branch, Courier, Customer, Order } from "@/types";

interface PricePreview {
  qty_bottles: number;
  milk_price: number;
  bottle_deposit: number;
  total_price: number;
  formula: string;
  bottles_on_customer: number;
  deposit_bottles: number;
  suggested_deposit: number;
  deposit_per_bottle: number;
}

function formatRp(n: number) {
  return `Rp ${n.toLocaleString("id-ID")}`;
}

export default function NewOrderPage() {
  const router = useRouter();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [branchId, setBranchId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [qtyBottles, setQtyBottles] = useState(1);
  const [bottleDeposit, setBottleDeposit] = useState(0);
  const [depositManual, setDepositManual] = useState(false);
  const [courierId, setCourierId] = useState("");
  const [notes, setNotes] = useState("");
  const [price, setPrice] = useState<PricePreview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api<Branch[]>("/api/v1/branches", {}, getToken()).then((b) => {
      setBranches(b);
      if (b[0]) setBranchId(b[0].id);
    });
  }, []);

  useEffect(() => {
    if (!branchId) return;
    const branch = branches.find((b) => b.id === branchId);
    if (branch) {
      api<Courier[]>(`/api/v1/couriers?branch_code=${branch.code}`, {}, getToken()).then(setCouriers);
    }
    setCourierId("");
  }, [branchId, branches]);

  useEffect(() => {
    if (qtyBottles < 1 || !customerId) {
      setPrice(null);
      return;
    }
    const qs = new URLSearchParams({
      qty_bottles: String(qtyBottles),
      customer_id: customerId,
    });
    if (depositManual) qs.set("bottle_deposit", String(bottleDeposit));
    api<PricePreview>(`/api/v1/pricing/calculate?${qs}`, {}, getToken()).then((p) => {
      setPrice(p);
      if (!depositManual) setBottleDeposit(p.suggested_deposit);
    });
  }, [qtyBottles, customerId, depositManual, depositManual ? bottleDeposit : null]);

  function handleCustomerChange(id: string, customer: Customer | null) {
    setCustomerId(id);
    setSelectedCustomer(customer);
    setDepositManual(false);
    setBottleDeposit(0);
    setPrice(null);
    setError("");
  }

  function handleBranchChange(id: string) {
    setBranchId(id);
    setCustomerId("");
    setSelectedCustomer(null);
    setPrice(null);
    setError("");
  }

  function resetDeposit() {
    setDepositManual(false);
    if (price) setBottleDeposit(price.suggested_deposit);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!customerId) {
      setError("Pilih customer terlebih dahulu");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api<Order>(
        "/api/v1/orders",
        {
          method: "POST",
          body: JSON.stringify({
            customer_id: customerId,
            branch_id: branchId,
            qty_bottles: qtyBottles,
            bottle_deposit: bottleDeposit,
            courier_id: courierId || null,
            notes: notes || null,
          }),
        },
        getToken(),
      );
      router.push("/orders");
    } catch {
      setError("Gagal menyimpan order. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  const canSubmit = Boolean(customerId && price);

  return (
    <div className="mx-auto max-w-6xl pb-4">
      <header className="mb-5">
        <h1 className="font-display text-xl font-bold text-primary-dark sm:text-2xl">Input Order</h1>
        <p className="mt-0.5 text-xs text-muted sm:text-sm">
          Harga susu mengikuti tier produk · Deposit Rp10rb/botol baru
        </p>
      </header>

      <form onSubmit={onSubmit}>
        <div className="grid gap-5 lg:grid-cols-[1fr_280px] lg:items-start lg:gap-6 xl:grid-cols-[1fr_300px]">
          {/* ——— Kolom kiri: input ——— */}
          <div className="space-y-4">
            {/* Cabang + Customer */}
            <section className="card overflow-hidden">
              <div className="border-b border-border/60 bg-accent/20 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Cabang</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {branches.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleBranchChange(b.id)}
                      aria-pressed={branchId === b.id}
                      className={`rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 ${
                        branchId === b.id
                          ? "bg-primary text-white shadow-sm"
                          : "border border-border bg-white text-foreground hover:bg-accent"
                      }`}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-4">
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">Customer</p>
                  <p className="text-[11px] text-muted">Tap chip atau ketik min. 2 huruf</p>
                </div>
                <CustomerSearch
                  branchId={branchId}
                  value={customerId}
                  onChange={handleCustomerChange}
                  showMap
                />
              </div>
            </section>

            {/* Detail order — muncul setelah customer dipilih */}
            {customerId && (
              <section className="card space-y-4 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Detail Order</p>

                {/* Qty botol */}
                <div>
                  <label htmlFor="qty-bottles" className="mb-2 block text-sm font-medium">Jumlah Botol</label>
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-accent/20 p-2">
                    <button
                      type="button"
                      onClick={() => setQtyBottles((q) => Math.max(1, q - 1))}
                      disabled={qtyBottles <= 1}
                      className="touch-target rounded-lg bg-white shadow-sm disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50"
                      aria-label="Kurangi"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      id="qty-bottles"
                      type="number"
                      min={1}
                      max={50}
                      inputMode="numeric"
                      className="w-14 border-0 bg-transparent text-center text-lg font-bold outline-none"
                      value={qtyBottles}
                      onChange={(e) =>
                        setQtyBottles(Math.min(50, Math.max(1, Number(e.target.value) || 1)))
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setQtyBottles((q) => Math.min(50, q + 1))}
                      disabled={qtyBottles >= 50}
                      className="touch-target rounded-lg bg-white shadow-sm disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50"
                      aria-label="Tambah"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <div className="ml-auto flex gap-1">
                      {[1, 2, 3, 4].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setQtyBottles(n)}
                          className={`min-h-9 min-w-9 rounded-lg text-sm font-medium ${
                            qtyBottles === n
                              ? "bg-primary text-white"
                              : "bg-white text-muted hover:text-foreground"
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="order-courier" className="mb-1 block text-sm font-medium">Kurir</label>
                    <select
                      id="order-courier"
                      className="input-field"
                      value={courierId}
                      onChange={(e) => setCourierId(e.target.value)}
                    >
                      <option value="">Belum assign</option>
                      {couriers.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="order-notes" className="mb-1 block text-sm font-medium">Catatan</label>
                    <input
                      id="order-notes"
                      className="input-field"
                      placeholder="Opsional..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>
              </section>
            )}

            {error && (
              <p className="alert-error" role="alert">
                {error}
              </p>
            )}
          </div>

          {/* ——— Kolom kanan: ringkasan (sticky desktop) ——— */}
          <aside className="lg:sticky lg:top-20">
            <div className="card overflow-hidden">
              <div className="border-b border-border bg-accent/30 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-primary-dark">
                  <Calculator className="h-4 w-4" />
                  Ringkasan
                </div>
              </div>

              <div className="space-y-3 p-4">
                {!price ? (
                  <p className="py-6 text-center text-sm text-muted">
                    Pilih customer untuk hitung harga
                  </p>
                ) : (
                  <>
                    {selectedCustomer && (
                      <p className="truncate text-sm font-medium">{selectedCustomer.name}</p>
                    )}

                    {price.deposit_bottles === 0 ? (
                      <p className="rounded-lg bg-primary/10 px-3 py-2 text-xs leading-relaxed text-primary-dark">
                        Repeat order — {price.bottles_on_customer} botol sudah ada, bayar susu saja
                      </p>
                    ) : (
                      <p className="rounded-lg bg-accent px-3 py-2 text-xs leading-relaxed">
                        +{price.deposit_bottles} botol baru
                        <span className="text-muted">
                          {" "}({price.qty_bottles} − {price.bottles_on_customer})
                        </span>
                      </p>
                    )}

                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="text-muted">Susu</span>
                        <span className="shrink-0 font-medium">{formatRp(price.milk_price)}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-muted">Deposit</span>
                        <span className="shrink-0 font-medium">{formatRp(price.bottle_deposit)}</span>
                      </div>
                    </div>

                    {/* Edit deposit inline */}
                    <div className="rounded-lg border border-border/80 bg-background p-3">
                      <div className="mb-1.5 flex items-center justify-between">
                        <label htmlFor="order-deposit" className="text-xs font-medium text-muted">Deposit (edit)</label>
                        {depositManual && (
                          <button
                            type="button"
                            onClick={resetDeposit}
                            className="flex items-center gap-0.5 text-xs text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50 rounded"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden />
                            Reset
                          </button>
                        )}
                      </div>
                      <input
                        id="order-deposit"
                        type="number"
                        min={0}
                        step={10000}
                        inputMode="numeric"
                        className="input-field !py-2 text-right font-medium"
                        value={bottleDeposit}
                        onChange={(e) => {
                          setDepositManual(true);
                          setBottleDeposit(Math.max(0, Number(e.target.value)));
                        }}
                      />
                      <p className="mt-1 text-[11px] text-muted">
                        Otomatis: {formatRp(price.suggested_deposit)}
                      </p>
                    </div>

                    <div className="flex items-baseline justify-between border-t border-border pt-3">
                      <span className="font-semibold">Total</span>
                      <span className="font-display text-2xl font-bold text-primary">
                        {formatRp(price.total_price)}
                      </span>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={loading || !canSubmit}
                  className="btn-primary w-full !py-3 text-base disabled:opacity-50"
                >
                  {loading ? "Menyimpan..." : "Simpan Order"}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </form>
    </div>
  );
}
