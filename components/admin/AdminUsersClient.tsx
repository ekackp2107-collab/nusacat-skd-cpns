"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, ShieldCheck, KeyRound, Ban, CheckCircle2, Loader2 } from "lucide-react";
import { useToast } from "../ToastProvider";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  targetInstansi: string | null;
  isActive: boolean;
  createdAt: string;
  totalAttempts: number;
  submittedAttempts: number;
  passedCount: number;
  bestScore: number;
  totalViolations: number;
}

export function AdminUsersClient() {
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const [resetTarget, setResetTarget] = useState<AdminUserRow | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (roleFilter !== "ALL") qs.set("role", roleFilter);
      const res = await fetch(`/api/admin/users?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setUsers(json.users ?? []);
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    const t = setTimeout(fetchUsers, 200);
    return () => clearTimeout(t);
  }, [fetchUsers]);

  const patchUser = async (payload: {
    id: string;
    role?: "USER" | "ADMIN";
    isActive?: boolean;
    newPassword?: string;
  }) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: "Aksi ditolak", description: json.error, variant: "error" });
      return false;
    }
    toast({ title: "Data user berhasil diperbarui", variant: "success" });
    fetchUsers();
    return true;
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">
          Manajemen User ({users.length})
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Kelola akun peserta &amp; admin, ubah role RBAC, blokir akun, serta reset password.
        </p>
      </div>

      <div className="surface-card rounded-2xl p-4 grid sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, atau target instansi..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
        >
          <option value="ALL">Semua Role</option>
          <option value="USER">Role USER</option>
          <option value="ADMIN">Role ADMIN</option>
        </select>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-navy-900 dark:text-sky-400" />
        </div>
      ) : (
        <div className="space-y-3">
          {users.map((u) => (
            <div
              key={u.id}
              className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm sm:text-base font-extrabold text-navy-900 dark:text-white truncate">
                    {u.name}
                  </p>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      u.role === "ADMIN"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {u.role}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      u.isActive
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                    }`}
                  >
                    {u.isActive ? "Aktif" : "Diblokir"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate">
                  {u.email} {u.targetInstansi ? `· ${u.targetInstansi}` : ""}
                </p>
                <p className="text-[11px] font-mono text-slate-500">
                  Tryout: {u.submittedAttempts} · Lulus PG: {u.passedCount} · Best: {u.bestScore} ·
                  Pelanggaran: {u.totalViolations}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    patchUser({ id: u.id, role: u.role === "ADMIN" ? "USER" : "ADMIN" })
                  }
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{u.role === "ADMIN" ? "Jadikan USER" : "Jadikan ADMIN"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => patchUser({ id: u.id, isActive: !u.isActive })}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    u.isActive
                      ? "border-red-200 dark:border-red-900 text-crimson-600 dark:text-red-400 hover:bg-red-50"
                      : "border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50"
                  }`}
                >
                  {u.isActive ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{u.isActive ? "Blokir" : "Aktifkan"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setResetTarget(u);
                    setNewPassword("");
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Reset Password</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="max-w-md w-full surface-elevated rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-extrabold text-navy-900 dark:text-white">
              Reset Password: {resetTarget.name}
            </h3>
            <p className="text-xs text-slate-500">Email: {resetTarget.email}</p>
            <input
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Password baru minimal 8 karakter"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={newPassword.length < 8}
                onClick={async () => {
                  const ok = await patchUser({ id: resetTarget.id, newPassword });
                  if (ok) setResetTarget(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-navy-900 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
              >
                Simpan Password Baru
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
