"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useAuthGuard } from "@/lib/auth";
import AdminSidebar, { adminNav } from "@/components/AdminSidebar";

function isNavActive(pathname: string, href: string): boolean {
  if (href === "/orders") return pathname === "/orders";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function MobileBottomNav({
  pathname,
  onMenuOpen,
}: {
  pathname: string;
  onMenuOpen: () => void;
}) {
  return (
    <nav className="mobile-bottom-nav shrink-0 lg:hidden" aria-label="Navigasi utama">
      <div className="mx-auto grid max-w-7xl grid-cols-5 gap-0 px-1 py-1.5">
        {adminNav.slice(0, 4).map((item) => {
          const active = isNavActive(pathname, item.href);
          const Icon = item.icon;
          const short =
            item.label === "Input Order"
              ? "Input"
              : item.label === "Pending Map"
                ? "Map"
                : item.label.split(" ")[0];
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50 ${
                active ? "text-primary" : "text-muted"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "text-primary" : ""}`} />
              <span className="truncate">{short}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onMenuOpen}
          className="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-xs font-medium text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50"
          aria-label="Buka menu lengkap"
        >
          <Menu className="h-5 w-5" />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const ready = useAuthGuard();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add("admin-app");
    return () => {
      document.documentElement.classList.remove("admin-app");
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted">
        Memuat...
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-background lg:overflow-x-visible">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Lewati ke konten utama
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-primary-dark text-white lg:flex">
        <AdminSidebar />
      </aside>

      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup overlay"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(100%,280px)] flex-col border-r border-border bg-primary-dark text-white shadow-xl transition-transform duration-300 motion-reduce:transition-none lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <AdminSidebar
          showClose
          onClose={() => setMobileOpen(false)}
          onNavigate={() => setMobileOpen(false)}
        />
      </aside>

      <div className="admin-mobile-shell flex min-h-0 flex-col overflow-hidden lg:min-h-screen lg:pl-64">
        <header className="z-30 shrink-0 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
          <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-6">
            <Link href="/dashboard" className="flex items-center gap-2">
              <Image src="/logo.svg" alt="Seraya" width={32} height={32} className="lg:hidden" />
              <span className="font-display text-base font-semibold lowercase text-primary-dark sm:text-lg">
                seraya
              </span>
            </Link>
            <p className="hidden text-xs text-muted sm:block">Admin Panel</p>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto flex w-full min-h-0 min-w-0 max-w-7xl flex-1 flex-col overflow-x-clip overflow-y-auto overscroll-y-contain px-4 py-4 sm:px-6 sm:py-6 lg:overflow-x-visible lg:px-8"
        >
          {children}
        </main>

        <MobileBottomNav pathname={pathname} onMenuOpen={() => setMobileOpen(true)} />
      </div>
    </div>
  );
}
