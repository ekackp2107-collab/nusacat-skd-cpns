"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Shuffle,
  Clock,
  ShieldCheck,
  Play,
  CheckCircle2,
  XCircle,
  Loader2,
  Maximize2,
  EyeOff,
  Lock,
  ArrowRight,
  X,
  RotateCcw,
} from "lucide-react";
import { useToast } from "./ToastProvider";

interface PackageCardItem {
  id: string;
  code: string;
  title: string;
  description: string | null;
  durationSeconds: number;
  composition: { TWK: number; TIU: number; TKP: number };
  userAttempts: number;
  bestScore: number | null;
  everPassed: boolean;
}

interface ActiveAttemptSummary {
  id: string;
  title: string;
  mode: string;
  expiresAt: string;
}

export function TryoutHubClient({
  packages,
  activeAttempt,
  totalActiveQuestions,
}: {
  packages: PackageCardItem[];
  activeAttempt: ActiveAttemptSummary | null;
  totalActiveQuestions: number;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [selectedStart, setSelectedStart] = useState<{
    mode: "TRYOUT_PAKET" | "TRYOUT_ACAK";
    packageCode?: string;
    title: string;
    durationMinutes: number;
  } | null>(null);

  const [strictAntiCheat, setStrictAntiCheat] = useState(true);
  const [pledgeAccepted, setPledgeAccepted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [resettingActive, setResettingActive] = useState(false);
  const [resetAllModal, setResetAllModal] = useState(false);
  const [resettingAll, setResettingAll] = useState(false);

  const hasHistory = packages.some((p) => p.userAttempts > 0) || Boolean(activeAttempt);

  const handleResetActive = async () => {
    if (!activeAttempt) return;
    setResettingActive(true);
    try {
      const res = await fetch(`/api/attempts/${activeAttempt.id}/reset`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Gagal reset", description: json.error, variant: "error" });
        return;
      }
      toast({ title: "Ujian di-reset · 110 soal acak baru siap!", variant: "success" });
      router.push(`/ujian/${json.attempt.id}`);
    } finally {
      setResettingActive(false);
    }
  };

  const handleResetAllHistory = async () => {
    setResettingAll(true);
    try {
      const res = await fetch("/api/attempts/reset-all", { method: "DELETE" });
      if (!res.ok) {
        toast({ title: "Gagal reset riwayat", variant: "error" });
        return;
      }
      setResetAllModal(false);
      toast({ title: "Semua riwayat tryout di-reset", variant: "success" });
      router.refresh();
    } finally {
      setResettingAll(false);
    }
  };

  const handleConfirmStart = async () => {
    if (!selectedStart) return;
    setStarting(true);
    try {
      if (strictAntiCheat && typeof document !== "undefined") {
        try {
          if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
          }
        } catch {
          // ignore on unsupported mobile browsers
        }
      }

      const res = await fetch("/api/attempts/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: selectedStart.mode,
          packageCode: selectedStart.packageCode,
          antiCheatEnabled: strictAntiCheat,
          maxViolations: strictAntiCheat ? 5 : 10,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Gagal memulai", description: data.error, variant: "error" });
        return;
      }

      router.push(`/ujian/${data.attempt.id}`);
    } catch {
      toast({ title: "Koneksi gagal", variant: "error" });
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">
            Tryout CAT
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            110 soal acak · 100 menit · Anti-curang.
          </p>
        </div>

        {hasHistory && (
          <button
            id="open-reset-all-btn"
            type="button"
            onClick={() => setResetAllModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-crimson-600 hover:text-crimson-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Resume Banner */}
      {activeAttempt && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Clock className="w-4 h-4 text-amber-700 shrink-0" />
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
              {activeAttempt.title}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {activeAttempt.mode !== "DUET" && (
              <button
                type="button"
                disabled={resettingActive}
                onClick={handleResetActive}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-300 text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                {resettingActive ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5" />
                )}
                <span>Reset</span>
              </button>
            )}
            <Link
              href={`/ujian/${activeAttempt.id}`}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold whitespace-nowrap"
            >
              <span>Lanjut</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Smart Random 110 Card */}
      <section className="rounded-2xl bg-navy-900 text-white p-4 sm:p-6 flex items-center justify-between gap-4 shadow-sm">
        <div className="min-w-0 space-y-1">
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
            <Shuffle className="w-3 h-3" /> Acak Pintar
          </span>
          <h2 className="text-base sm:text-xl font-extrabold truncate">
            Tryout Acak 110 Soal
          </h2>
          <p className="text-xs text-slate-300">
            Acak dari {totalActiveQuestions.toLocaleString("id-ID")} soal · 30 TWK, 35 TIU, 45 TKP.
          </p>
        </div>
        <button
          id="start-smart-random-btn"
          type="button"
          onClick={() => {
            setPledgeAccepted(false);
            setSelectedStart({
              mode: "TRYOUT_ACAK",
              title: "Tryout Acak 110 Soal",
              durationMinutes: 100,
            });
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-navy-950 font-extrabold text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Mulai</span>
        </button>
      </section>

      {/* Curated Packages Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-extrabold text-navy-900 dark:text-white">
            Paket Tryout ({packages.length})
          </h2>
          <span className="text-[11px] font-mono text-slate-400">110 soal · 100m</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {packages.map((pkg) => {
            const ready =
              pkg.composition.TWK >= 30 &&
              pkg.composition.TIU >= 35 &&
              pkg.composition.TKP >= 45;
            const mins = Math.round(pkg.durationSeconds / 60);

            return (
              <article
                key={pkg.id}
                className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3 hover:border-navy-900 dark:hover:border-sky-500 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-navy-50 dark:bg-sky-950/60 text-navy-900 dark:text-sky-300">
                      {pkg.code}
                    </span>
                    {pkg.bestScore !== null && (
                      <span
                        className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${
                          pkg.everPassed ? "text-emerald-600" : "text-crimson-600"
                        }`}
                      >
                        {pkg.everPassed ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        {pkg.bestScore}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white truncate">
                    {pkg.title}
                  </h3>
                  <p className="text-[11px] font-mono text-slate-500">
                    {mins}m · {pkg.userAttempts}x coba
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => {
                    setPledgeAccepted(false);
                    setSelectedStart({
                      mode: "TRYOUT_PAKET",
                      packageCode: pkg.code,
                      title: pkg.title,
                      durationMinutes: mins,
                    });
                  }}
                  className="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-40 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Mulai
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Compact Integrity Pledge Modal */}
      {selectedStart && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm surface-elevated rounded-2xl overflow-hidden animate-fade-up">
            <div className="bg-navy-900 text-white px-4 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <h3 className="text-sm font-extrabold truncate">{selectedStart.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStart(null)}
                aria-label="Tutup"
                className="p-1 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-2.5">
                  <p className="font-mono text-sm font-extrabold text-navy-900 dark:text-white">
                    110
                  </p>
                  <p className="text-[10px] text-slate-500">Soal</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-2.5">
                  <p className="font-mono text-sm font-extrabold text-navy-900 dark:text-white">
                    {selectedStart.durationMinutes}m
                  </p>
                  <p className="text-[10px] text-slate-500">Waktu</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-2.5">
                  <p className="font-mono text-sm font-extrabold text-crimson-600 dark:text-red-400">
                    {strictAntiCheat ? "5x" : "10x"}
                  </p>
                  <p className="text-[10px] text-slate-500">Batas Curang</p>
                </div>
              </div>

              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <Maximize2 className="w-3.5 h-3.5 text-navy-700 dark:text-sky-400 shrink-0" />
                  <span>Mode layar penuh (Fullscreen).</span>
                </li>
                <li className="flex items-center gap-2">
                  <EyeOff className="w-3.5 h-3.5 text-navy-700 dark:text-sky-400 shrink-0" />
                  <span>Pindah tab / multi-tab tercatat otomatis.</span>
                </li>
                <li className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-navy-700 dark:text-sky-400 shrink-0" />
                  <span>Copy-paste &amp; kunci diblokir saat ujian.</span>
                </li>
              </ul>

              <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Anti-Curang Ketat (Auto-Submit 5x)
                </span>
                <input
                  type="checkbox"
                  checked={strictAntiCheat}
                  onChange={(e) => setStrictAntiCheat(e.target.checked)}
                  className="h-4 w-4 accent-navy-900"
                />
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  id="pledge-checkbox"
                  type="checkbox"
                  checked={pledgeAccepted}
                  onChange={(e) => setPledgeAccepted(e.target.checked)}
                  className="h-4 w-4 accent-navy-900"
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Saya siap mengerjakan dengan jujur.
                </span>
              </label>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedStart(null)}
                  className="py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  id="confirm-start-exam-btn"
                  type="button"
                  disabled={!pledgeAccepted || starting}
                  onClick={handleConfirmStart}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
                >
                  {starting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Mulai</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reset All Tryout History Modal */}
      {resetAllModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm surface-elevated rounded-2xl p-5 space-y-4 animate-fade-up">
            <div>
              <h3 className="text-base font-extrabold text-navy-900 dark:text-white">
                Reset Semua Tryout?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Riwayat &amp; sesi aktif dihapus agar Anda bisa mengulang dari 0 dengan 1.100 soal
                acak segar.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={resettingAll}
                onClick={() => setResetAllModal(false)}
                className="py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                id="confirm-reset-all-btn"
                type="button"
                disabled={resettingAll}
                onClick={handleResetAllHistory}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-crimson-600 hover:bg-crimson-700 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer"
              >
                {resettingAll ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
