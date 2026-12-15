"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Database,
  UploadCloud,
  Package,
  Users,
  Swords,
  Menu,
  X,
  ArrowLeft,
  LogOut,
  PlusCircle,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";
import type { ShellUser } from "./AppShell";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard Admin", icon: LayoutDashboard, exact: true },
  { href: "/admin/soal", label: "Bank Soal", icon: Database, exact: false },
  { href: "/admin/soal/tambah", label: "Tambah Soal", icon: PlusCircle, exact: true },
  { href: "/admin/soal/import", label: "Import / Export", icon: UploadCloud, exact: true },
  { href: "/admin/paket", label: "Paket Tryout", icon: Package, exact: false },
  { href: "/admin/users", label: "Manajemen User", icon: Users, exact: false },
  { href: "/admin/duet", label: "Monitor Duet & Anti-Cheat", icon: Swords, exact: false },
];

export function AdminShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    if (href === "/admin/soal") {
      return (
        pathname === "/admin/soal" ||
        (pathname.startsWith("/admin/soal/") &&
          !pathname.startsWith("/admin/soal/tambah") &&
          !pathname.startsWith("/admin/soal/import"))
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-navy-950 text-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
        <Link href="/admin" onClick={() => setDrawerOpen(false)}>
          <BrandLogo darkText />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Tutup menu admin"
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/10">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wider uppercase bg-amber-500/15 text-amber-300 border border-amber-400/20">
          Panel Pengelola CAT
        </span>
      </div>

      <nav aria-label="Navigasi Admin" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                active
                  ? "bg-white text-navy-950 shadow-sm"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1.5">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Mode Peserta (User)</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-500/15 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar ({user.name})</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop & Panel */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#101a28]/95 backdrop-blur-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi admin"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                Admin Panel NusaCAT
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                Pengelolaan 1.100+ Bank Soal, Paket CAT, User & Pengawasan Anti-Kecurangan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {user.name}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {user.email}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
