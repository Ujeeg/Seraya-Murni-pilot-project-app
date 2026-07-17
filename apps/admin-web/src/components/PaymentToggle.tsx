"use client";

import type { PaymentMethod, PaymentStatus } from "@/types";

interface Props {
  status: PaymentStatus;
  method?: PaymentMethod | null;
  onChange: (status: PaymentStatus, method?: PaymentMethod) => void;
}

export default function PaymentToggle({ status, method, onChange }: Props) {
  const isPaid = status === "lunas";

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={isPaid}
        onClick={() => onChange(isPaid ? "belum_bayar" : "lunas", method ?? "cash")}
        className={`toggle-track ${isPaid ? "bg-success" : "bg-border"}`}
      >
        <span className={`toggle-thumb ${isPaid ? "translate-x-5" : ""}`} />
      </button>
      <span className={`min-w-[42px] text-xs font-medium ${isPaid ? "text-success" : "text-warning"}`}>
        {isPaid ? "Lunas" : "Belum"}
      </span>
      {isPaid && (
        <select
          className="rounded-lg border border-border px-2 py-1 text-xs"
          value={method ?? "cash"}
          onChange={(e) => onChange("lunas", e.target.value as PaymentMethod)}
        >
          <option value="cash">Cash</option>
          <option value="transfer">Transfer</option>
          <option value="qris">QRIS</option>
        </select>
      )}
    </div>
  );
}
