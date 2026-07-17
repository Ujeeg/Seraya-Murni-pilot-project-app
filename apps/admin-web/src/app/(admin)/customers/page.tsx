"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import CustomerEditModal from "@/components/CustomerEditModal";
import GeoLocationField, { type GeoValue } from "@/components/GeoLocationField";
import type { Branch, Customer } from "@/types";
import { Pencil } from "lucide-react";

const emptyGeo: GeoValue = { latitude: null, longitude: null, gmaps_link: "" };

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    branch_id: "",
    geo: emptyGeo,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function loadCustomers() {
    setLoading(true);
    setError("");
    const qs = new URLSearchParams({ limit: "200" });
    if (search) qs.set("search", search);
    api<Customer[]>(`/api/v1/customers?${qs}`, {}, getToken())
      .then(setCustomers)
      .catch(() => {
        setCustomers([]);
        setError("Tidak bisa memuat customer. Pastikan API backend aktif di port 8000.");
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    api<Branch[]>("/api/v1/branches", {}, getToken()).then((b) => {
      setBranches(b);
      if (b[0]) setForm((f) => ({ ...f, branch_id: b[0].id }));
    });
  }, []);

  useEffect(() => {
    const t = setTimeout(loadCustomers, 300);
    return () => clearTimeout(t);
  }, [search]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const body: Record<string, unknown> = {
      name: form.name,
      phone: form.phone,
      address: form.address,
      branch_id: form.branch_id,
    };
    if (form.geo.latitude != null) body.latitude = form.geo.latitude;
    if (form.geo.longitude != null) body.longitude = form.geo.longitude;
    if (form.geo.gmaps_link) body.gmaps_link = form.geo.gmaps_link;

    await api("/api/v1/customers", { method: "POST", body: JSON.stringify(body) }, getToken());
    setShowForm(false);
    setForm({ name: "", phone: "", address: "", branch_id: branches[0]?.id ?? "", geo: emptyGeo });
    loadCustomers();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-primary-dark">Customer</h1>
          <p className="text-sm text-muted">{customers.length} customer ditampilkan</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="btn-primary"
          aria-expanded={showForm}
        >
          + Customer Baru
        </button>
      </div>

      <div>
        <label htmlFor="customer-search" className="sr-only">Cari customer</label>
        <input
          id="customer-search"
          className="input-field max-w-md"
          placeholder="Cari nama atau telepon..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && (
        <p className="alert-error" role="alert">{error}</p>
      )}

      {showForm && (
        <form onSubmit={onSubmit} className="card grid gap-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="new-customer-name" className="mb-1 block text-sm font-medium">Nama</label>
              <input
                id="new-customer-name"
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label htmlFor="new-customer-phone" className="mb-1 block text-sm font-medium">Telepon</label>
              <input
                id="new-customer-phone"
                className="input-field"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Alamat & Lokasi GPS</label>
            <GeoLocationField
              address={form.address}
              onAddressChange={(address) => setForm({ ...form, address })}
              value={form.geo}
              onChange={(geo) => setForm({ ...form, geo })}
            />
          </div>
          <div>
            <label htmlFor="new-customer-branch" className="mb-1 block text-sm font-medium">Cabang</label>
            <select
              id="new-customer-branch"
              className="input-field"
              value={form.branch_id}
              onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
              required
            >
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <button type="submit" className="btn-primary">Simpan</button>
        </form>
      )}

      {editCustomer && (
        <CustomerEditModal
          customer={editCustomer}
          branches={branches}
          onClose={() => setEditCustomer(null)}
          onSaved={loadCustomers}
        />
      )}

      <div aria-live="polite" aria-busy={loading}>
      {loading ? (
        <p className="text-muted">Memuat...</p>
      ) : (
        <div className="table-responsive overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[700px] text-sm">
            <thead>
              <tr className="border-b border-border bg-accent/40 text-left text-muted">
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Telepon</th>
                <th className="px-4 py-3">Cabang</th>
                <th className="px-4 py-3">Botol di Customer</th>
                <th className="px-4 py-3">GPS</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="border-b border-border/60">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3">{c.phone}</td>
                  <td className="px-4 py-3">{c.branch?.name ?? "-"}</td>
                  <td className="px-4 py-3">{c.bottles_on_customer}</td>
                  <td className="px-4 py-3">
                    {c.latitude && c.longitude ? (
                      <a href={c.gmaps_link ?? `https://www.google.com/maps?q=${c.latitude},${c.longitude}`} target="_blank" rel="noreferrer" className="text-primary underline">
                        Ada
                      </a>
                    ) : (
                      <span className="text-muted">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">{c.churn_status}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setEditCustomer(c)}
                      className="btn-secondary flex items-center gap-1 !px-2 !py-1 !text-xs"
                    >
                      <Pencil className="h-3 w-3" aria-hidden />
                      Edit
                    </button>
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
