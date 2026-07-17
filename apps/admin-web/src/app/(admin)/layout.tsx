"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuthGuard } from "@/lib/auth";
import AdminSidebar, { adminNav } from "@/components/AdminSidebar";

const SIDEBAR_KEY = "origimilk-sidebar-hidden";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const ready = useAuthGuard();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopHidden, setDesktopHidden] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setDesktopHidden(localStorage.getItem(SIDEBAR_KEY) === "1");
    setHydrated(true);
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

  function toggleDesktopSidebar() {
    setDesktopHidden((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
      return next;
    });
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-muted">
        Memuat...
      </div>
    );
  }

  const sidebarVisibleDesktop = hydrated && !desktopHidden;

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Lewati ke konten utama
      </a>
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-primary-dark text-white transition-transform duration-300 motion-reduce:transition-none lg:flex ${
          sidebarVisibleDesktop ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <AdminSidebar />
      </aside>

      {/* Mobile / tablet drawer */}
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

      <div
        className={`flex min-h-screen flex-col transition-[padding] duration-300 motion-reduce:transition-none ${
          sidebarVisibleDesktop ? "lg:pl-64" : "lg:pl-0"
        }`}
      >
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
          <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="touch-target rounded-lg border border-border text-primary-dark hover:bg-accent lg:hidden"
                aria-label="Buka menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={toggleDesktopSidebar}
                className="touch-target hidden rounded-lg border border-border text-primary-dark hover:bg-accent lg:inline-flex"
                aria-label={desktopHidden ? "Tampilkan navigasi" : "Sembunyikan navigasi"}
                title={desktopHidden ? "Tampilkan navigasi" : "Sembunyikan navigasi"}
              >
                {desktopHidden ? (
                  <PanelLeftOpen className="h-5 w-5" />
                ) : (
                  <PanelLeftClose className="h-5 w-5" />
                )}
              </button>
              <Link href="/dashboard" className="flex items-center gap-2">
                <Image src="/logo.svg" alt="Seraya" width={32} height={32} className="lg:hidden" />
                <span className="font-display text-base font-semibold lowercase text-primary-dark sm:text-lg">
                  seraya
                </span>
              </Link>
            </div>
            <p className="hidden text-xs text-muted sm:block">Admin Panel</p>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 pb-24 sm:px-6 sm:py-6 lg:px-8 lg:pb-6">
          {children}
        </main>

        {/* Bottom nav — mobile & tablet */}
        <nav className="mobile-bottom-nav sticky bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur lg:hidden" aria-label="Navigasi utama">
          <div className="grid grid-cols-5 gap-0 px-1 py-1.5">
            {adminNav.slice(0, 4).map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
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
                  className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-xs font-medium transition ${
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
              onClick={() => setMobileOpen(true)}
              className="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-xs font-medium text-muted"
              aria-label="Buka menu lengkap"
            >
              <Menu className="h-5 w-5" />
              <span>Menu</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
