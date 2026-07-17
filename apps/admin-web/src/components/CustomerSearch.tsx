"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  MapPin,
  Phone,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import CustomerLocationMap from "./CustomerLocationMap";
import type { Customer } from "@/types";

interface Props {
  branchId: string;
  value: string;
  onChange: (customerId: string, customer: Customer | null) => void;
  showMap?: boolean;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function CustomerAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const dim = size === "sm" ? "h-8 w-8 text-xs" : "h-10 w-10 text-sm";
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-white ${dim}`}
      aria-hidden
    >
      {initials(name)}
    </div>
  );
}

export default function CustomerSearch({ branchId, value, onChange, showMap = false }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [recent, setRecent] = useState<Customer[]>([]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!value) {
      setSelected(null);
      setQuery("");
      setMapOpen(false);
    }
  }, [value, branchId]);

  useEffect(() => {
    if (!branchId) {
      setRecent([]);
      return;
    }
    api<Customer[]>(`/api/v1/customers?branch_id=${branchId}&limit=12`, {}, getToken()).then(setRecent);
  }, [branchId]);

  useEffect(() => {
    if (!branchId || query.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const t = setTimeout(() => {
      api<Customer[]>(
        `/api/v1/customers?branch_id=${branchId}&search=${encodeURIComponent(query)}&limit=15`,
        {},
        getToken(),
      )
        .then(setResults)
        .finally(() => setLoading(false));
    }, 280);
    return () => clearTimeout(t);
  }, [query, branchId]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  function pick(c: Customer) {
    setSelected(c);
    setQuery(c.name);
    setOpen(false);
    onChange(c.id, c);
  }

  function clear() {
    setSelected(null);
    setQuery("");
    setResults([]);
    onChange("", null);
    setOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const isSearching = query.length >= 2;
  const showPanel = open && !selected;
  const panelItems = isSearching ? results : recent;
  const hasCoords = Boolean(selected?.latitude && selected?.longitude);

  if (selected) {
    return (
      <div ref={ref} className="space-y-2">
        <div className="flex items-center gap-3 rounded-xl border border-primary/25 bg-white p-3 shadow-sm">
          <CustomerAvatar name={selected.name} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-primary-dark">{selected.name}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3 shrink-0" />
                {selected.phone}
              </span>
              <span className="text-border">·</span>
              <span>{selected.bottles_on_customer} botol</span>
            </p>
          </div>
          <button
            type="button"
            onClick={clear}
            className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-accent"
          >
            Ganti
          </button>
        </div>

        {selected.address && (
          <p className="px-1 text-xs leading-relaxed text-muted line-clamp-2">{selected.address}</p>
        )}

        {showMap && (
          <div className="overflow-hidden rounded-xl border border-border/80 bg-white">
            <button
              type="button"
              onClick={() => setMapOpen((v) => !v)}
              className="flex w-full items-center justify-between px-3 py-2.5 text-xs font-medium text-primary hover:bg-accent/40"
            >
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {hasCoords ? "Lihat lokasi GPS" : "Belum ada GPS"}
              </span>
              {mapOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {mapOpen && (
              <div className="border-t border-border/60 px-3 pb-3">
                <CustomerLocationMap customer={selected} />
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={ref} className="space-y-2">
      <div
        className={`relative rounded-xl border bg-white transition-shadow ${
          open
            ? "border-primary shadow-md ring-2 ring-primary/15"
            : "border-border shadow-sm hover:border-primary/40"
        }`}
      >
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </div>
          <input
            ref={inputRef}
            className="min-w-0 flex-1 border-0 bg-transparent py-1.5 text-sm outline-none placeholder:text-muted/80"
            placeholder={branchId ? "Ketik nama atau nomor telepon..." : "Pilih cabang dulu"}
            value={query}
            disabled={!branchId}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => branchId && setOpen(true)}
            autoComplete="off"
            required={!value}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults([]);
                inputRef.current?.focus();
              }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-accent"
              aria-label="Hapus pencarian"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {showPanel && (
          <div className="border-t border-border/70">
            <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
              {isSearching ? (loading ? "Mencari..." : "Hasil pencarian") : "Pilih cepat"}
            </p>
            <ul className="max-h-52 overflow-y-auto pb-1">
              {!loading && panelItems.length === 0 && (
                <li className="flex flex-col items-center gap-1 px-4 py-6 text-center">
                  <UserRound className="h-8 w-8 text-border" />
                  <p className="text-sm text-muted">
                    {isSearching ? "Customer tidak ditemukan" : "Belum ada customer di cabang ini"}
                  </p>
                </li>
              )}
              {panelItems.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-accent/70"
                    onClick={() => pick(c)}
                  >
                    <CustomerAvatar name={c.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-medium text-foreground">{c.name}</span>
                        <span className="shrink-0 text-xs text-muted">{c.phone}</span>
                      </div>
                      {c.bottles_on_customer > 0 && (
                        <span className="mt-0.5 inline-block rounded bg-primary/10 px-1.5 py-px text-[10px] font-medium text-primary">
                          {c.bottles_on_customer} botol
                        </span>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {!open && branchId && recent.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {recent.slice(0, 6).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => pick(c)}
              className="max-w-[9.5rem] truncate rounded-full border border-border bg-white px-3 py-1 text-xs font-medium text-foreground transition hover:border-primary/40 hover:bg-accent"
              title={c.name}
            >
              {c.name.split(" ")[0]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
