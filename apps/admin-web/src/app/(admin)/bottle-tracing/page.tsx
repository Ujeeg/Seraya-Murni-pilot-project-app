"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { BottlesAtCustomersOverview, Branch } from "@/types";
import { BottleWine, RefreshCw, Users } from "lucide-react";

export default function BottleTracingPage() {
  const [data, setData] = useState<BottlesAtCustomersOverview | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchFilter, setBranchFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    const qs = branchFilter ? `?branch_id=${branchFilter}` : "";
    api<BottlesAtCustomersOverview>(`/api/v1/bottles/at-customers${qs}`, {}, getToken())
      .then(setData)
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    api<Branch[]>("/api/v1/branches", {}, getToken()).then(setBranches);
  }, []);

  useEffect(() => {
    load();
  }, [branchFilter]);

  const filteredCustomers = (data?.customers ?? []).filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.phone.includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-primary-dark">
            <BottleWine className="h-6 w-6 text-primary" />
            Botol di Customer
          </h1>
          <p className="text-sm text-muted">Tracking deposit botol yang masih ada di customer</p>
        </div>
        <button
          type="button"
          onClick={load}
          className="btn-secondary flex items-center gap-1 !py-2"
          aria-label="Refresh data botol"
        >
          <RefreshCw className="h-4 w-4" aria-hidden />
          Refresh
        </button>
      </div>

      {data && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="card p-5">
            <p className="text-xs text-muted">Total botol di customer</p>
            <p className="mt-1 text-3xl font-bold text-primary">{data.total_bottles}</p>
            <p className="mt-1 text-xs text-muted">
              {branchFilter ? "Filter cabang aktif" : "Semua cabang"}
            </p>
          </div>
          <div className="card p-5">
            <p className="flex items-center gap-1 text-xs text-muted">
              <Users className="h-3 w-3" />
              Jumlah customer punya botol
            </p>
            <p className="mt-1 text-3xl font-bold text-primary-dark">{data.customer_count}</p>
            <p className="mt-1 text-xs text-muted">Deposit belum kembali</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter cabang">
        <button
          type="button"
          onClick={() => setBranchFilter("")}
          aria-pressed={!branchFilter}
          className={`btn-secondary !py-1.5 !text-xs ${!branchFilter ? "!bg-accent" : ""}`}
        >
          Semua
        </button>
        {branches.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setBranchFilter(b.id)}
            aria-pressed={branchFilter === b.id}
            className={`btn-secondary !py-1.5 !text-xs ${branchFilter === b.id ? "!bg-accent" : ""}`}
          >
            {b.name}
          </button>
        ))}
      </div>

      {data && !branchFilter && (
        <section className="card overflow-hidden">
          <div className="border-b border-border px-5 py-4">
            <h2 className="font-semibold">Ringkasan per Cabang</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-border bg-accent/30 text-left text-muted">
                  <th className="px-5 py-3">Cabang</th>
                  <th className="px-5 py-3">Total Botol</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.by_branch.map((row) => (
                  <tr key={row.branch_id} className="border-b border-border/50">
                    <td className="px-5 py-3 font-medium">{row.branch_name}</td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-semibold text-primary">
                        {row.total_bottles}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-muted">{row.customer_count}</td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => setBranchFilter(row.branch_id)}
                        className="text-xs text-primary underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50 rounded"
                      >
                        Lihat detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 className="font-semibold">
            Daftar Customer
            {branchFilter && (
              <span className="ml-2 text-sm font-normal text-muted">
                — {branches.find((b) => b.id === branchFilter)?.name}
              </span>
            )}
          </h2>
          <label htmlFor="bottle-search" className="sr-only">Cari customer</label>
          <input
            id="bottle-search"
            className="input-field max-w-xs !py-1.5"
            placeholder="Cari nama / telepon..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div aria-live="polite" aria-busy={loading}>
        {loading ? (
          <p className="px-5 py-8 text-center text-muted">Memuat...</p>
        ) : filteredCustomers.length === 0 ? (
          <p className="px-5 py-8 text-center text-muted">Tidak ada botol di customer</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b border-border bg-accent/30 text-left text-muted">
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Telepon</th>
                  <th className="px-5 py-3">Cabang</th>
                  <th className="px-5 py-3 text-right">Botol</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((c) => (
                  <tr key={c.id} className="border-b border-border/50 hover:bg-accent/20">
                    <td className="px-5 py-3 font-medium">{c.name}</td>
                    <td className="px-5 py-3 text-muted">{c.phone}</td>
                    <td className="px-5 py-3">{c.branch?.name ?? "-"}</td>
                    <td className="px-5 py-3 text-right">
                      <span className="inline-block min-w-[2rem] rounded-full bg-primary/10 px-2.5 py-0.5 font-bold text-primary">
                        {c.bottles_on_customer}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </section>
    </div>
  );
}
