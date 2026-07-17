import type { DeliveryStatus } from "@/types";

export const DELIVERY_STATUS_OPTIONS: { value: DeliveryStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "shipped", label: "Dikirim" },
  { value: "delivered", label: "Selesai" },
];

/** Map nilai lama (assigned/cancelled) ke 3 status operasional. */
export function normalizeDeliveryStatus(status: string): DeliveryStatus {
  if (status === "shipped" || status === "delivered") return status;
  return "pending";
}

export function deliveryStatusLabel(status: string): string {
  return DELIVERY_STATUS_OPTIONS.find((o) => o.value === normalizeDeliveryStatus(status))?.label ?? "Pending";
}
