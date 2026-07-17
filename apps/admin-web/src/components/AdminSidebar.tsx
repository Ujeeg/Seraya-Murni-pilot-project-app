"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  MapPin,
  Users,
  Truck,
  LogOut,
  BottleWine,
  X,
} from "lucide-react";
import { logout } from "@/lib/auth";

export const adminNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/orders", label: "Order", icon: Package },
  { href: "/orders/new", label: "Input Order", icon: PlusCircle },
  { href: "/pending-map", label: "Pending Map", icon: MapPin },
  { href: "/customers", label: "Customer", icon: Users },
  { href: "/bottle-tracing", label: "Botol di Customer", icon: BottleWine },
  { href: "/couriers", label: "Kurir", icon: Truck },
] as const;

interface Props {
  onNavigate?: () => void;
  showClose?: boolean;
  onClose?: () => void;
}

export default function AdminSidebar({ onNavigate, showClose, onClose }: Props) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-white/10 p-4 lg:p-5">
        <div className="flex items-center gap-3">
          <Image src="/logo.svg" alt="Seraya" width={40} height={40} />
          <div>
            <p className="font-display text-lg font-semibold lowercase leading-tight">seraya</p>
            <p className="text-xs text-white/60">Admin Panel</p>
          </div>
        </div>
        {showClose && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="touch-target shrink-0 rounded-lg text-white/70 hover:bg-white/10 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {adminNav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
                active ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            logout();
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </button>
      </div>
    </div>
  );
}
