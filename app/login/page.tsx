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
  UserCheck,
  CheckCircle2,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";

const TEST_ACCOUNTS = [
  {
    id: "saputra",
    label: "Saputra",
    badge: "User 1",
    email: "saputra@nusacat.id",
    password: "SaputraCPNS2026!",
    isAdmin: false,
  },
  {
    id: "leoni",
    label: "Leoni",
    badge: "User 2",
    email: "leoni@nusacat.id",
    password: "LeoniCPNS2026!",
    isAdmin: false,
  },
  {
    id: "admin",
    label: "Admin",
    badge: "Pengelola",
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
  const [filledHint, setFilledHint] = useState("");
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
        setError(data.error || "Gagal masuk. Periksa kembali kredensial Anda.");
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
      setError("Koneksi terputus. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  // ONLY auto-fills form inputs without auto-submitting login
  const fillFormAccount = (account: (typeof TEST_ACCOUNTS)[number]) => {
    setEmail(account.email);
    setPassword(account.password);
    setShowPassword(true);
    setError("");
    setFilledHint(
      `Form terisi untuk akun ${account.label} (${account.email}). Klik tombol "Masuk Sekarang" untuk login.`
    );
    setTimeout(() => {
      submitBtnRef.current?.focus();
    }, 60);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <header className="h-16 px-4 sm:px-6 flex items-center justify-between max-w-7xl w-full mx-auto">
        <Link href="/">
          <BrandLogo />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-5 animate-fade-up">
          <div className="surface-elevated rounded-2xl p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">
                Masuk ke NusaCAT
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Lanjutkan simulasi Tryout CAT, Latihan, atau Duet Room SKD CPNS.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 px-4 py-3 text-sm text-red-700 dark:text-red-300 font-medium"
              >
                {error}
              </div>
            )}

            {filledHint && (
              <div
                role="status"
                className="mb-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{filledHint}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFilledHint("");
                    }}
                    placeholder="nama@email.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-navy-900 dark:focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFilledHint("");
                    }}
                    placeholder="Masukkan password"
                    className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-navy-900 dark:focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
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
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-900"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-sm text-slate-600 dark:text-slate-400 mt-6">
              Belum punya akun peserta?{" "}
              <Link
                href="/register"
                className="font-bold text-navy-900 dark:text-sky-400 hover:underline"
              >
                Daftar Gratis
              </Link>
            </p>
          </div>

          {/* Helper Buttons: Fill Form Only (Does NOT Auto-Login) */}
          <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-navy-900 dark:text-white">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>Tombol Bantu Isi Form Tes (Saputra, Leoni &amp; Admin)</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Klik tombol di bawah untuk mengisi email &amp; password ke form (tidak langsung
                login — tekan <strong>Masuk Sekarang</strong> setelahnya).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {TEST_ACCOUNTS.map((acc) => (
                <button
                  key={acc.id}
                  id={`fill-account-${acc.id}`}
                  type="button"
                  onClick={() => fillFormAccount(acc)}
                  className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    acc.isAdmin
                      ? "border-amber-300 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/35 hover:bg-amber-100/80 dark:hover:bg-amber-950/60"
                      : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-navy-900 dark:hover:border-sky-400 hover:bg-navy-50 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-xs font-extrabold ${
                        acc.isAdmin
                          ? "text-amber-900 dark:text-amber-300"
                          : "text-navy-900 dark:text-white"
                      }`}
                    >
                      {acc.isAdmin ? (
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {acc.label}
                        </span>
                      ) : (
                        acc.label
                      )}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        acc.isAdmin
                          ? "bg-amber-200/80 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200"
                          : "bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {acc.badge}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] truncate mt-1 font-mono ${
                      acc.isAdmin
                        ? "text-amber-800/80 dark:text-amber-400/80"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {acc.email}
                  </p>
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
