"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { Branch, Courier } from "@/types";

export default function CouriersPage() {
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchFilter, setBranchFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", branch_id: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  function loadCouriers() {
    setLoading(true);
    const qs = branchFilter ? `?branch_code=${branchFilter}` : "";
    api<Courier[]>(`/api/v1/couriers${qs}`, {}, getToken())
      .then(setCouriers)
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    api<Branch[]>("/api/v1/branches", {}, getToken()).then((b) => {
      setBranches(b);
      if (b[0]) setForm((f) => ({ ...f, branch_id: b[0].id }));
    });
  }, []);

  useEffect(() => {
    loadCouriers();
  }, [branchFilter]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api("/api/v1/couriers", { method: "POST", body: JSON.stringify(form) }, getToken());
      setShowForm(false);
      setForm({ name: "", phone: "", branch_id: branches[0]?.id ?? "" });
      loadCouriers();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-primary-dark">Manajemen Kurir</h1>
          <p className="text-sm text-muted">{couriers.length} kurir aktif</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="btn-primary"
          aria-expanded={showForm}
        >
          + Kurir Baru
        </button>
      </div>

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
            onClick={() => setBranchFilter(b.code)}
            aria-pressed={branchFilter === b.code}
            className={`btn-secondary !py-1.5 !text-xs ${branchFilter === b.code ? "!bg-accent" : ""}`}
          >
            {b.name}
          </button>
        ))}
      </div>

      {showForm && (
        <form onSubmit={onSubmit} className="card grid gap-3 p-5 sm:grid-cols-2">
          <div>
            <label htmlFor="courier-name" className="mb-1 block text-sm font-medium">Nama kurir</label>
            <input
              id="courier-name"
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label htmlFor="courier-phone" className="mb-1 block text-sm font-medium">Telepon</label>
            <input
              id="courier-phone"
              className="input-field"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="courier-branch" className="mb-1 block text-sm font-medium">Cabang</label>
            <select
              id="courier-branch"
              className="input-field"
              value={form.branch_id}
              onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
              required
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={saving} className="btn-primary sm:col-span-2 disabled:opacity-50">
            {saving ? "Menyimpan..." : "Simpan Kurir"}
          </button>
        </form>
      )}

      <div aria-live="polite" aria-busy={loading}>
        {loading ? (
          <p className="text-muted">Memuat...</p>
        ) : (
          <div className="table-responsive overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b border-border bg-accent/40 text-left text-muted">
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">Telepon</th>
                  <th className="px-4 py-3">Cabang</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {couriers.map((c) => (
                  <tr key={c.id} className="border-b border-border/60">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3">{c.phone}</td>
                    <td className="px-4 py-3">{c.branch?.name ?? "-"}</td>
                    <td className="px-4 py-3">
                      <span className={c.is_active ? "badge-success" : "badge-muted"}>
                        {c.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
