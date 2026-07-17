"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { useFocusTrap } from "@/lib/useFocusTrap";
import GeoLocationField, { type GeoValue } from "@/components/GeoLocationField";
import type { Branch, Customer } from "@/types";

interface Props {
  customer: Customer;
  branches: Branch[];
  onClose: () => void;
  onSaved: () => void;
}

export default function CustomerEditModal({ customer, branches, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    name: customer.name,
    phone: customer.phone,
    address: customer.address,
    branch_id: customer.branch_id,
    churn_status: customer.churn_status,
    geo: {
      latitude: customer.latitude ? Number(customer.latitude) : null,
      longitude: customer.longitude ? Number(customer.longitude) : null,
      gmaps_link: customer.gmaps_link ?? "",
    } as GeoValue,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(dialogRef, true, onClose);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const body: Record<string, unknown> = {
        name: form.name,
        phone: form.phone,
        address: form.address,
        branch_id: form.branch_id,
        churn_status: form.churn_status,
      };
      if (form.geo.latitude != null) body.latitude = form.geo.latitude;
      if (form.geo.longitude != null) body.longitude = form.geo.longitude;
      if (form.geo.gmaps_link) body.gmaps_link = form.geo.gmaps_link;

      await api(`/api/v1/customers/${customer.id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }, getToken());
      onSaved();
      onClose();
    } catch {
      setError("Gagal menyimpan perubahan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-customer-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 id="edit-customer-title" className="text-lg font-semibold">Edit Customer</h2>
          <button
            type="button"
            onClick={onClose}
            className="touch-target rounded-lg p-1 text-muted hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50"
            aria-label="Tutup dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-customer-name" className="mb-1 block text-sm font-medium">Nama</label>
              <input
                id="edit-customer-name"
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label htmlFor="edit-customer-phone" className="mb-1 block text-sm font-medium">Telepon</label>
              <input
                id="edit-customer-phone"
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
              mapHeight="280px"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-customer-branch" className="mb-1 block text-sm font-medium">Cabang</label>
              <select
                id="edit-customer-branch"
                className="input-field"
                value={form.branch_id}
                onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-customer-status" className="mb-1 block text-sm font-medium">Status</label>
              <select
                id="edit-customer-status"
                className="input-field"
                value={form.churn_status}
                onChange={(e) => setForm({ ...form, churn_status: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="churn">Churn</option>
              </select>
            </div>
          </div>

          {error && <p className="text-sm text-danger" role="alert">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Batal
            </button>
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
