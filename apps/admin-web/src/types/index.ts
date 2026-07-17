export type PaymentStatus = "belum_bayar" | "lunas";
export type PaymentMethod = "cash" | "transfer" | "qris";
export type DeliveryStatus = "pending" | "assigned" | "shipped" | "delivered" | "cancelled";
export type BranchCode = "bandung" | "kbp" | "karawang";

export interface Branch {
  id: string;
  code: BranchCode;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  qty_bottles: number;
  milk_price: string;
}

export interface Customer {
  id: string;
  branch_id: string;
  name: string;
  phone: string;
  address: string;
  latitude?: string | null;
  longitude?: string | null;
  gmaps_link?: string | null;
  bottles_on_customer: number;
  bottles_ordered_total?: number;
  churn_status: string;
  branch?: Branch;
}

export interface Courier {
  id: string;
  branch_id: string;
  name: string;
  phone: string;
  is_active: boolean;
  branch?: Branch;
}

export interface Order {
  id: string;
  order_number: string | null;
  customer_id: string;
  branch_id: string;
  courier_id: string | null;
  qty_bottles: number;
  milk_price: string;
  bottle_deposit: string;
  total_price: string;
  payment_status: PaymentStatus;
  payment_method?: PaymentMethod | null;
  delivery_status: DeliveryStatus;
  shipping_date: string | null;
  notes: string | null;
  customer?: Customer;
  branch?: Branch;
  courier?: Courier;
  product?: Product;
}

export interface BranchChartItem {
  branch_name: string;
  branch_code: string;
  order_count: number;
  bottle_count: number;
  revenue: number;
}

export interface DashboardSummary {
  total_orders: number;
  total_bottles: number;
  unpaid_orders: number;
  pending_delivery: number;
  total_customers: number;
  branches: BranchChartItem[];
}

export interface PaginatedOrders {
  items: Order[];
  total: number;
  page: number;
  page_size: number;
}

export interface PendingMapItem {
  order_id: string;
  order_number: string | null;
  customer_name: string;
  customer_phone: string;
  address: string;
  latitude: string | null;
  longitude: string | null;
  gmaps_link: string | null;
  branch_name: string;
  courier_name: string | null;
  delivery_status: DeliveryStatus;
  qty_bottles: number;
  payment_status: PaymentStatus;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
}

export interface GeocodeResult {
  display_name: string;
  latitude: number;
  longitude: number;
  gmaps_link: string;
}

export interface BranchBottlesSummary {
  branch_id: string;
  branch_name: string;
  branch_code: BranchCode;
  total_bottles: number;
  customer_count: number;
}

export interface BottlesAtCustomersOverview {
  total_bottles: number;
  customer_count: number;
  by_branch: BranchBottlesSummary[];
  customers: Customer[];
}
