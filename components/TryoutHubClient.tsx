"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ClipboardCheck,
  Shuffle,
  Clock,
  ShieldAlert,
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

  const handleConfirmStart = async () => {
    if (!selectedStart) return;
    setStarting(true);
    try {
      // Request fullscreen on user gesture for authentic CAT experience
      if (strictAntiCheat && typeof document !== "undefined") {
        try {
          if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
          }
        } catch {
          // Some mobile browsers block fullscreen; exam room handles gracefully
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
        toast({
          title: "Tidak dapat memulai tryout",
          description: data.error,
          variant: "error",
        });
        return;
      }

      router.push(`/ujian/${data.attempt.id}`);
    } catch {
      toast({ title: "Gagal menghubungi server", variant: "error" });
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-navy-700 dark:text-sky-400">
          Mode 2 · Simulasi CAT BKN Resmi
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-1">
          Tryout CAT SKD CPNS 2026
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          110 soal (30 TWK · 35 TIU · 45 TKP) dalam 100 menit tanpa tampilan jawaban saat ujian,
          dilengkapi pengawasan anti-kecurangan dan penilaian server resmi.
        </p>
      </div>

      {/* Resume IN_PROGRESS Banner */}
      {activeAttempt && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Ujian Belum Selesai
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {activeAttempt.title}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Anda memiliki sesi ujian aktif yang waktunya masih berjalan.
              </p>
            </div>
          </div>
          <Link
            href={`/ujian/${activeAttempt.id}`}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold shrink-0"
          >
            <span>Lanjutkan Ujian</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Smart Random 110 Hero Card */}
      <section className="rounded-2xl bg-navy-900 text-white p-5 sm:p-7 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/10 text-amber-300 text-xs font-bold">
              <Shuffle className="w-3.5 h-3.5" />
              <span>Generator Smart Random 110</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Tryout Acak Pintar dari {totalActiveQuestions.toLocaleString("id-ID")} Bank Soal
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Server merakit 110 soal acak proporsional (tepat 30 TWK + 35 TIU + 45 TKP) tanpa
              duplikasi dan memprioritaskan butir soal yang belum pernah Anda kerjakan.
            </p>
          </div>
          <button
            id="start-smart-random-btn"
            type="button"
            onClick={() => {
              setPledgeAccepted(false);
              setSelectedStart({
                mode: "TRYOUT_ACAK",
                title: "Tryout Acak Pintar 110 Soal",
                durationMinutes: 100,
              });
            }}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-navy-950 font-extrabold text-sm shadow-sm shrink-0 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Mulai Tryout Acak</span>
          </button>
        </div>
      </section>

      {/* Curated Packages Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-navy-900 dark:text-white">
            Paket Tryout Terkurasi ({packages.length} Paket)
          </h2>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            TWK 30 · TIU 35 · TKP 45
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {packages.map((pkg) => {
            const ready =
              pkg.composition.TWK >= 30 &&
              pkg.composition.TIU >= 35 &&
              pkg.composition.TKP >= 45;
            const mins = Math.round(pkg.durationSeconds / 60);

            return (
              <article
                key={pkg.id}
                className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-navy-900 dark:hover:border-sky-500 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold uppercase px-2.5 py-1 rounded-md bg-navy-50 dark:bg-sky-950/60 text-navy-900 dark:text-sky-300">
                      {pkg.code}
                    </span>
                    {pkg.bestScore !== null ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          pkg.everPassed
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                        }`}
                      >
                        {pkg.everPassed ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        Best: {pkg.bestScore}
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-400">
                        Belum dicoba
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-navy-900 dark:text-white leading-snug">
                    {pkg.title}
                  </h3>
                  {pkg.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {pkg.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span>
                      {pkg.composition.TWK + pkg.composition.TIU + pkg.composition.TKP} soal ·{" "}
                      {mins} menit
                    </span>
                    <span>{pkg.userAttempts}x dikerjakan</span>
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
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-40 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>{ready ? "Mulai Paket Ini" : "Komposisi Belum Lengkap"}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Pre-Exam Integrity Pledge & Anti-Cheat Modal */}
      {selectedStart && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg surface-elevated rounded-2xl overflow-hidden animate-fade-up">
            <div className="bg-navy-900 text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Pakta Integritas CAT BKN
                  </p>
                  <h3 className="text-sm sm:text-base font-extrabold">{selectedStart.title}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStart(null)}
                aria-label="Tutup dialog"
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3">
                  <p className="font-mono text-base font-extrabold text-navy-900 dark:text-white">
                    110
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Soal</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3">
                  <p className="font-mono text-base font-extrabold text-navy-900 dark:text-white">
                    {selectedStart.durationMinutes}m
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Timer Server</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3">
                  <p className="font-mono text-base font-extrabold text-crimson-600 dark:text-red-400">
                    Maks {strictAntiCheat ? 5 : 10}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Batas Pelanggaran</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-crimson-600" />
                  Aturan Pengawasan Anti-Kecurangan Aktif:
                </p>
                <ul className="space-y-1.5">
                  <li className="flex items-start gap-2">
                    <Maximize2 className="w-3.5 h-3.5 text-navy-700 dark:text-sky-400 shrink-0 mt-0.5" />
                    <span>
                      Ujian dijalankan dalam <strong>Mode Layar Penuh (Fullscreen)</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <EyeOff className="w-3.5 h-3.5 text-navy-700 dark:text-sky-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Pindah tab, membuka aplikasi lain, atau multi-tab</strong> tercatat ke
                      server. Mencapai batas pelanggaran memicu <strong>Auto-Submit</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Lock className="w-3.5 h-3.5 text-navy-700 dark:text-sky-400 shrink-0 mt-0.5" />
                    <span>
                      Copy-paste, klik kanan, &amp; DevTools diblokir. Kunci &amp; pembahasan hanya
                      terbuka setelah ujian selesai.
                    </span>
                  </li>
                </ul>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Mode Pengawasan Ketat CAT (Auto-Submit 5 Pelanggaran)
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Disarankan untuk simulasi kondisi CAT BKN sebenarnya
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={strictAntiCheat}
                  onChange={(e) => setStrictAntiCheat(e.target.checked)}
                  className="h-4 w-4 accent-navy-900"
                />
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  id="pledge-checkbox"
                  type="checkbox"
                  checked={pledgeAccepted}
                  onChange={(e) => setPledgeAccepted(e.target.checked)}
                  className="h-4 w-4 mt-0.5 accent-navy-900"
                />
                <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  Saya berjanji mengerjakan tryout ini secara jujur, mandiri, dan memahami sistem
                  timer server serta deteksi anti-kecurangan.
                </span>
              </label>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedStart(null)}
                  className="flex-1 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  id="confirm-start-exam-btn"
                  type="button"
                  disabled={!pledgeAccepted || starting}
                  onClick={handleConfirmStart}
                  className="flex-[1.6] inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-40 text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
                >
                  {starting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menyiapkan Ruang CAT...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>Mulai Ujian Sekarang</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
