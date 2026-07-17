import { Suspense } from "react";
import { OrdersTableSkeleton } from "@/components/Skeleton";
import OrdersPage from "./orders-content";

export default function Page() {
  return (
    <Suspense fallback={<OrdersTableSkeleton />}>
      <OrdersPage />
    </Suspense>
  );
}
