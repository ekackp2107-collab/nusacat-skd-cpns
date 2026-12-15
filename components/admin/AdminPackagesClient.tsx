"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Plus,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
  Loader2,
  Shuffle,
} from "lucide-react";
import { useToast } from "../ToastProvider";

interface AdminPackageItem {
  id: string;
  code: string;
  title: string;
  description: string | null;
  durationSeconds: number;
  isActive: boolean;
  attemptCount: number;
  composition: { TWK: number; TIU: number; TKP: number };
  totalQuestions: number;
  isValidComposition: boolean;
  isCustomGenerated: boolean;
}

export function AdminPackagesClient() {
  const { toast } = useToast();
  const [packages, setPackages] = useState<AdminPackageItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [autoGenerate, setAutoGenerate] = useState(true);
  const [creating, setCreating] = useState(false);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/packages", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setPackages(json.packages ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  const handleToggle = async (pkg: AdminPackageItem) => {
    const res = await fetch("/api/admin/packages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: pkg.id, isActive: !pkg.isActive }),
    });
    if (res.ok) {
      toast({
        title: `${pkg.code} ${!pkg.isActive ? "diaktifkan" : "dinonaktifkan"}`,
        variant: "success",
      });
      fetchPackages();
    }
  };

  const handleRegenerate = async (pkg: AdminPackageItem) => {
    const res = await fetch("/api/admin/packages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: pkg.id, regenerate: true }),
    });
    if (res.ok) {
      toast({ title: `Komposisi ${pkg.code} di-generate ulang (110 soal acak)`, variant: "success" });
      fetchPackages();
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toLowerCase(),
          title: title.trim(),
          description: description.trim(),
          durationSeconds: 6000,
          autoGenerate,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Gagal membuat paket", description: json.error, variant: "error" });
        return;
      }
      toast({ title: `Paket ${json.package.code} berhasil dibuat`, variant: "success" });
      setCode("");
      setTitle("");
      setDescription("");
      setShowCreate(false);
      fetchPackages();
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">
            Manajemen Paket Tryout ({packages.length})
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Audit komposisi wajib 30 TWK + 35 TIU + 45 TKP = 110 soal serta generate paket baru.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs sm:text-sm font-bold cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah / Generate Paket Baru</span>
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="surface-elevated rounded-2xl p-5 sm:p-6 space-y-4 animate-fade-up"
        >
          <h2 className="text-base font-extrabold text-navy-900 dark:text-white">
            Buat Paket Tryout Baru
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Kode Paket (slug)
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="paket-11"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Judul Paket
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Paket Tryout 11 — Simulasi Ekstra"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Deskripsi Singkat
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paket tryout 110 soal (30 TWK + 35 TIU + 45 TKP) dalam 100 menit."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={autoGenerate}
              onChange={(e) => setAutoGenerate(e.target.checked)}
              className="h-4 w-4 accent-navy-900"
            />
            <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
              Auto-generate 110 soal proporsional (30 TWK + 35 TIU + 45 TKP) dari bank soal aktif
            </span>
          </label>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-extrabold cursor-pointer"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shuffle className="w-4 h-4" />}
              <span>Simpan Paket</span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-navy-900 dark:text-sky-400" />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {packages.map((pkg) => (
            <div key={pkg.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded bg-navy-50 dark:bg-sky-950 text-navy-900 dark:text-sky-300">
                    {pkg.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggle(pkg)}
                    className={`inline-flex items-center gap-1 text-xs font-bold cursor-pointer ${
                      pkg.isActive ? "text-emerald-600" : "text-slate-400"
                    }`}
                  >
                    {pkg.isActive ? (
                      <ToggleRight className="w-5 h-5" />
                    ) : (
                      <ToggleLeft className="w-5 h-5" />
                    )}
                    {pkg.isActive ? "Aktif" : "Nonaktif"}
                  </button>
                </div>

                <h3 className="text-sm font-extrabold text-navy-900 dark:text-white leading-snug">
                  {pkg.title}
                </h3>

                <div className="grid grid-cols-3 gap-2 font-mono text-center text-xs pt-1">
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/80 py-1.5">
                    <p className="text-[10px] text-slate-400">TWK</p>
                    <p className="font-bold">{pkg.composition.TWK}/30</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/80 py-1.5">
                    <p className="text-[10px] text-slate-400">TIU</p>
                    <p className="font-bold">{pkg.composition.TIU}/35</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/80 py-1.5">
                    <p className="text-[10px] text-slate-400">TKP</p>
                    <p className="font-bold">{pkg.composition.TKP}/45</p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    pkg.isValidComposition ? "text-emerald-700 dark:text-emerald-400" : "text-amber-600"
                  }`}
                >
                  {pkg.isValidComposition ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Valid 110
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5" /> {pkg.totalQuestions}/110
                    </>
                  )}
                </span>

                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-mono">{pkg.attemptCount}x</span>
                  {pkg.isCustomGenerated && (
                    <button
                      type="button"
                      onClick={() => handleRegenerate(pkg)}
                      title="Acak ulang 110 soal"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold hover:bg-slate-200 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> Acak
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
