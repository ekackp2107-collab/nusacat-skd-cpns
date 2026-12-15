"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardCheck,
  BookOpenCheck,
  Swords,
  History,
  Bookmark,
  UserCircle2,
  ShieldCheck,
  LogOut,
  Info,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  targetInstansi?: string | null;
}

const DESKTOP_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tryout", label: "Tryout CAT", icon: ClipboardCheck },
  { href: "/latihan", label: "Latihan", icon: BookOpenCheck },
  { href: "/duet", label: "Duet Room", icon: Swords },
  { href: "/riwayat", label: "Riwayat", icon: History },
  { href: "/bookmark", label: "Bookmark", icon: Bookmark },
];

const MOBILE_BOTTOM_NAV = [
  { href: "/dashboard", label: "Beranda", icon: LayoutDashboard },
  { href: "/tryout", label: "Tryout", icon: ClipboardCheck },
  { href: "/latihan", label: "Latihan", icon: BookOpenCheck },
  { href: "/duet", label: "Duet", icon: Swords },
  { href: "/riwayat", label: "Riwayat", icon: History },
];

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-[#101a28]/95 backdrop-blur-md no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/dashboard" className="shrink-0">
            <BrandLogo />
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Menu Utama" className="hidden lg:flex items-center gap-1">
            {DESKTOP_NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    active
                      ? "bg-navy-900 text-white dark:bg-sky-500/20 dark:text-sky-300"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-navy-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2">
            {user.role === "ADMIN" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 border border-amber-300/60 dark:border-amber-700/60 hover:bg-amber-200 dark:hover:bg-amber-900/60 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Admin Panel</span>
                <span className="sm:hidden">Admin</span>
              </Link>
            )}

            <Link
              href="/bookmark"
              aria-label="Soal Tersimpan"
              className={`lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                isActive("/bookmark")
                  ? "bg-navy-900 text-white border-navy-900"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              <Bookmark className="w-4 h-4" />
            </Link>

            <ThemeToggle />

            <Link
              href="/profil"
              className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border transition-colors ${
                isActive("/profil")
                  ? "border-navy-900 bg-navy-50 dark:bg-sky-950/60 dark:border-sky-500 text-navy-900 dark:text-sky-200"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
              }`}
            >
              <UserCircle2 className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline text-xs font-semibold max-w-[120px] truncate">
                {user.name}
              </span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Keluar"
              title="Keluar"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-crimson-600 hover:border-crimson-200 dark:hover:text-red-400 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-5 sm:py-8 pb-24 lg:pb-10">
        {children}
      </main>

      {/* Desktop Footer with MIT JalurASN License Attribution */}
      <footer className="hidden lg:block border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101a28] no-print">
        <div className="mx-auto max-w-7xl px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              NusaCAT SKD CPNS 2026
            </span>
            <span>·</span>
            <span>Acuan KepmenPANRB No. 674 Tahun 2026</span>
          </div>
          <div className="flex items-center gap-4">
            <span>
              Bank soal 1.100 butir open-source:{" "}
              <a
                href="https://github.com/RokiFauziErenJaegar/jalurasn"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-navy-900 dark:text-sky-400 hover:underline"
              >
                JalurASN (MIT License © 2026 Roki Fauzi)
              </a>
            </span>
            <Link
              href="/tentang"
              className="inline-flex items-center gap-1 hover:text-navy-900 dark:hover:text-white"
            >
              <Info className="w-3.5 h-3.5" />
              Tentang & Lisensi
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Bawah Mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#101a28]/95 backdrop-blur-md pb-safe no-print"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? "text-navy-900 dark:text-sky-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-navy-100 dark:bg-sky-500/20" : ""
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
