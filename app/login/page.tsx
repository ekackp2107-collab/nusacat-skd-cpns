"use client";

import React, { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";

const TEST_ACCOUNTS = [
  {
    id: "saputra",
    label: "Saputra",
    email: "saputra@nusacat.id",
    password: "SaputraCPNS2026!",
    isAdmin: false,
  },
  {
    id: "leoni",
    label: "Leoni",
    email: "leoni@nusacat.id",
    password: "LeoniCPNS2026!",
    isAdmin: false,
  },
  {
    id: "admin",
    label: "Admin",
    email: "admin@nusacat.id",
    password: "AdminCPNS2026!",
    isAdmin: true,
  },
] as const;

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const submitBtnRef = useRef<HTMLButtonElement | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [filledLabel, setFilledLabel] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Email atau password salah.");
        return;
      }

      const fallback = data.user?.role === "ADMIN" ? "/admin" : "/dashboard";
      const safeNext =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : fallback;
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setLoading(false);
    }
  };

  // ONLY fills form inputs without auto-submitting
  const fillFormAccount = (account: (typeof TEST_ACCOUNTS)[number]) => {
    setEmail(account.email);
    setPassword(account.password);
    setShowPassword(true);
    setError("");
    setFilledLabel(account.label);
    setTimeout(() => submitBtnRef.current?.focus(), 60);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <header className="h-14 px-4 flex items-center justify-between max-w-md w-full mx-auto">
        <Link href="/">
          <BrandLogo />
        </Link>
        <ThemeToggle className="h-8 w-8" />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-4">
        <div className="w-full max-w-sm space-y-4 animate-fade-up">
          <div className="surface-elevated rounded-2xl p-5 sm:p-6">
            <h1 className="text-xl font-extrabold tracking-tight text-navy-900 dark:text-white">
              Masuk
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
              Akses Tryout CAT, Latihan &amp; Duet Room.
            </p>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 font-semibold"
              >
                {error}
              </div>
            )}

            {filledLabel && (
              <div
                role="status"
                className="mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>Form {filledLabel} terisi — klik Masuk.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFilledLabel("");
                    }}
                    placeholder="nama@email.com"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-navy-900"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFilledLabel("");
                    }}
                    placeholder="Password"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-navy-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label="Lihat password"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                ref={submitBtnRef}
                id="login-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-bold text-sm cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Masuk</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-4">
              Belum punya akun?{" "}
              <Link href="/register" className="font-bold text-navy-900 dark:text-sky-400 hover:underline">
                Daftar
              </Link>
            </p>
          </div>

          {/* Ultra-Compact 3-Column Form Fill Chips (No Auto-Login) */}
          <div className="surface-card rounded-2xl p-3.5 space-y-2.5">
            <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Isi Form Tes (Klik lalu tekan Masuk)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {TEST_ACCOUNTS.map((acc) => (
                <button
                  key={acc.id}
                  id={`fill-account-${acc.id}`}
                  type="button"
                  onClick={() => fillFormAccount(acc)}
                  className={`py-2.5 px-2 rounded-xl border text-center text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
                    acc.isAdmin
                      ? "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 hover:bg-amber-100"
                      : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-navy-900 dark:text-white hover:border-navy-900"
                  }`}
                >
                  {acc.isAdmin ? (
                    <span className="inline-flex items-center justify-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {acc.label}
                    </span>
                  ) : (
                    acc.label
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <LoginFormInner />
    </Suspense>
  );
}
