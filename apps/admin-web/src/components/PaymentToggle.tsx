"use client";

import type { PaymentMethod, PaymentStatus } from "@/types";

const PAYMENT_OPTIONS = [
  { value: "belum_bayar", label: "Belum bayar" },
  { value: "lunas:cash", label: "Lunas · Cash" },
  { value: "lunas:transfer", label: "Lunas · Transfer" },
  { value: "lunas:qris", label: "Lunas · QRIS" },
] as const;

interface Props {
  status: PaymentStatus;
  method?: PaymentMethod | null;
  onChange: (status: PaymentStatus, method?: PaymentMethod) => void;
  orderId: string;
  orderLabel?: string;
}

function toSelectValue(status: PaymentStatus, method?: PaymentMethod | null): string {
  if (status !== "lunas") return "belum_bayar";
  return `lunas:${method ?? "cash"}`;
}

function parseSelectValue(value: string): { status: PaymentStatus; method?: PaymentMethod } {
  if (value === "belum_bayar") return { status: "belum_bayar" };
  const method = value.split(":")[1] as PaymentMethod;
  return { status: "lunas", method };
}

export default function PaymentToggle({ status, method, onChange, orderId, orderLabel }: Props) {
  const isPaid = status === "lunas";
  const selectValue = toSelectValue(status, method);

  return (
    <select
      id={`pay-${orderId}`}
      aria-label={orderLabel ? `Pembayaran order ${orderLabel}` : "Status pembayaran"}
      className={`input-field !w-auto !min-w-[9.5rem] !max-w-[11rem] !py-1.5 !pr-8 !text-xs font-medium ${
        isPaid
          ? "!border-success/35 !bg-success/10 !text-success"
          : "!border-warning/35 !bg-warning/10 !text-foreground"
      }`}
      value={selectValue}
      onChange={(e) => {
        const next = parseSelectValue(e.target.value);
        onChange(next.status, next.method);
      }}
    >
      {PAYMENT_OPTIONS.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}
