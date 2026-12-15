"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { User, Building2, Lock, Save, LogOut, Loader2, ShieldCheck } from "lucide-react";
import { useToast } from "./ToastProvider";

export function ProfileClient({
  user,
  stats,
}: {
  user: {
    id: string;
    name: string;
    email: string;
    role: "USER" | "ADMIN";
    targetInstansi: string | null;
    createdAt: string;
  };
  stats: { totalAttempts: number; passedCount: number; bookmarkCount: number };
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = useState(user.name);
  const [targetInstansi, setTargetInstansi] = useState(user.targetInstansi ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, targetInstansi }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Gagal menyimpan profil", description: data.error, variant: "error" });
        return;
      }
      toast({ title: "Profil berhasil diperbarui", variant: "success" });
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "change_password",
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Gagal ganti password", description: data.error, variant: "error" });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({ title: "Password berhasil diganti", variant: "success" });
    } finally {
      setSavingPass(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-navy-700 dark:text-sky-400">
          Pengaturan Akun
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-1">
          Profil Peserta
        </h1>
      </div>

      {/* Identity Card */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-navy-900 text-white font-mono text-xl font-extrabold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-extrabold text-navy-900 dark:text-white truncate">
                {user.name}
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-navy-50 dark:bg-sky-950/70 text-navy-900 dark:text-sky-300">
                <ShieldCheck className="w-3 h-3" />
                {user.role}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Bergabung sejak{" "}
              {new Date(user.createdAt).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3 py-2">
            <p className="font-mono text-lg font-extrabold text-navy-900 dark:text-white">
              {stats.totalAttempts}
            </p>
            <p className="text-[10px] text-slate-500">Tryout</p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3 py-2">
            <p className="font-mono text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
              {stats.passedCount}
            </p>
            <p className="text-[10px] text-slate-500">Lulus PG</p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3 py-2">
            <p className="font-mono text-lg font-extrabold text-amber-600">
              {stats.bookmarkCount}
            </p>
            <p className="text-[10px] text-slate-500">Bookmark</p>
          </div>
        </div>
      </section>

      {/* Edit Profile Form */}
      <form onSubmit={handleSaveProfile} className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-extrabold text-navy-900 dark:text-white">
          Informasi Peserta
        </h2>

        <div>
          <label
            htmlFor="prof-name"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
          >
            Nama Lengkap
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="prof-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="prof-instansi"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
          >
            Target Instansi / Formasi CPNS
          </label>
          <div className="relative">
            <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="prof-instansi"
              type="text"
              value={targetInstansi}
              onChange={(e) => setTargetInstansi(e.target.value)}
              placeholder="Contoh: Kementerian Keuangan RI / BKN"
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
        >
          {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Simpan Perubahan</span>
        </button>
      </form>

      {/* Change Password Form */}
      <form onSubmit={handleChangePassword} className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-extrabold text-navy-900 dark:text-white inline-flex items-center gap-2">
          <Lock className="w-4 h-4 text-navy-700 dark:text-sky-400" />
          <span>Ganti Password</span>
        </h2>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Password Saat Ini
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Password Baru (min. 8)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Konfirmasi Password Baru
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingPass}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-navy-900 dark:border-sky-500 text-navy-900 dark:text-sky-300 hover:bg-navy-50 dark:hover:bg-sky-950/50 text-sm font-bold cursor-pointer"
        >
          {savingPass && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Perbarui Password</span>
        </button>
      </form>

      {/* Mobile-Accessible Logout */}
      <div className="surface-card rounded-2xl p-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">Keluar dari Sesi</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Hapus sesi login dari perangkat ini dengan aman.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/60 text-crimson-600 dark:text-red-400 border border-red-200 dark:border-red-900 text-sm font-bold hover:bg-red-100 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );
}
