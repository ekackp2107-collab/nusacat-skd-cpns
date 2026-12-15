"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Bookmark,
  BookmarkCheck,
  Printer,
  Swords,
  ArrowRight,
  Flag,
  Loader2,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { OPTION_KEYS, VIOLATION_META, type OptionKey } from "@/lib/constants";
import { useToast } from "./ToastProvider";

interface ResultResponse {
  attempt: {
    id: string;
    mode: string;
    packageTitle: string | null;
    duetRoomCode: string | null;
    duetRoomTitle: string | null;
    totalQuestions: number;
    durationSeconds: number;
    durationUsedSec: number;
    startedAt: string;
    submittedAt: string;
    scoreTwk: number;
    scoreTiu: number;
    scoreTkp: number;
    scoreTotal: number;
    pgTwk: number;
    pgTiu: number;
    pgTkp: number;
    passedTwk: boolean;
    passedTiu: boolean;
    passedTkp: boolean;
    isPassedPg: boolean;
    violationCount: number;
    maxViolations: number;
    integrityStatus: "CLEAN" | "WARNING" | "FLAGGED";
    autoSubmitReason: string | null;
    participantName: string;
    targetInstansi: string | null;
  };
  subMateriStats: Array<{
    kat: "TWK" | "TIU" | "TKP";
    sub: string;
    total: number;
    answered: number;
    pointsEarned: number;
    maxPoints: number;
    accuracyPercent: number;
  }>;
  violations: Array<{
    id: string;
    type: string;
    severity: string;
    detail: string | null;
    questionIndex: number | null;
    createdAt: string;
  }>;
  questions: Array<{
    index: number;
    id: string;
    externalId: string;
    kat: "TWK" | "TIU" | "TKP";
    sub: string;
    q: string;
    pre: string | null;
    imageUrl: string | null;
    o: Record<OptionKey, string>;
    k: OptionKey | null;
    s: Record<OptionKey, number> | null;
    p: string;
    selectedOption: OptionKey | null;
    isFlagged: boolean;
    pointsEarned: number;
    timeSpentSec: number;
    isBookmarked: boolean;
  }>;
}

type ReviewFilter = "ALL" | "WRONG" | "CORRECT" | "FLAGGED" | "UNANSWERED" | "TWK" | "TIU" | "TKP";

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m} menit ${s} detik`;
}

export function ResultClient({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<ResultResponse | null>(null);
  const [filter, setFilter] = useState<ReviewFilter>("ALL");
  const [showViolations, setShowViolations] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const handleRetryRandom = async () => {
    setRetrying(true);
    try {
      const res = await fetch(`/api/attempts/${attemptId}/reset`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Gagal memulai ulang", description: json.error, variant: "error" });
        return;
      }
      router.push(`/ujian/${json.attempt.id}`);
    } catch {
      toast({ title: "Koneksi gagal", variant: "error" });
    } finally {
      setRetrying(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/attempts/${attemptId}/result`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Gagal memuat hasil tryout.");
        } else {
          setData(json);
        }
      } catch {
        setError("Koneksi terputus saat memuat hasil.");
      } finally {
        setLoading(false);
      }
    })();
  }, [attemptId]);

  const toggleBookmark = async (questionId: string) => {
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId }),
    });
    const json = await res.json();
    if (!res.ok) return;
    setData((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.map((q) =>
              q.id === questionId ? { ...q, isBookmarked: json.bookmarked } : q
            ),
          }
        : prev
    );
    toast({
      title: json.bookmarked ? "Soal disimpan ke Bookmark" : "Bookmark dihapus",
      variant: "success",
    });
  };

  const filteredQuestions = useMemo(() => {
    if (!data) return [];
    return data.questions.filter((q) => {
      if (filter === "TWK" || filter === "TIU" || filter === "TKP") return q.kat === filter;
      if (filter === "FLAGGED") return q.isFlagged;
      if (filter === "UNANSWERED") return !q.selectedOption;
      if (filter === "WRONG") {
        return q.kat === "TKP" ? q.pointsEarned < 4 : q.pointsEarned < 5;
      }
      if (filter === "CORRECT") {
        return q.kat === "TKP" ? q.pointsEarned === 5 : q.pointsEarned === 5;
      }
      return true;
    });
  }, [data, filter]);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-navy-900 dark:text-sky-400" />
        <p className="text-sm text-slate-500">Menghitung dan memuat pembahasan lengkap...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="surface-card rounded-2xl p-8 text-center space-y-3 max-w-lg mx-auto">
        <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
        <h1 className="text-lg font-extrabold text-navy-900 dark:text-white">
          Hasil Belum Tersedia
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{error}</p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-bold"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  const { attempt, subMateriStats, violations } = data;
  const maxTwk = attempt.totalQuestions <= 60 ? 75 : 150;
  const maxTiu = attempt.totalQuestions <= 60 ? 90 : 175;
  const maxTkp = attempt.totalQuestions <= 60 ? 110 : 225;
  const maxTotal = maxTwk + maxTiu + maxTkp;

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-lg sm:text-2xl font-extrabold text-navy-900 dark:text-white">
            {attempt.packageTitle ||
              (attempt.duetRoomTitle
                ? `Duet: ${attempt.duetRoomTitle}`
                : "Hasil Tryout Acak")}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="result-retry-random-btn"
            type="button"
            disabled={retrying}
            onClick={handleRetryRandom}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            {retrying ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" />
            )}
            <span>Ulang Acak</span>
          </button>
          {attempt.duetRoomCode && (
            <Link
              href={`/duet/${attempt.duetRoomCode}/hasil`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-bold whitespace-nowrap"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Papan Duet</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      {/* Big Passing Grade & Integrity Banner */}
      <section
        className={`rounded-2xl p-6 sm:p-7 text-white shadow-md ${
          attempt.isPassedPg ? "bg-emerald-800" : "bg-navy-900"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wider ${
                  attempt.isPassedPg
                    ? "bg-emerald-400/20 text-emerald-100 border border-emerald-300/30"
                    : "bg-red-500/25 text-red-100 border border-red-400/30"
                }`}
              >
                {attempt.isPassedPg ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
                {attempt.isPassedPg ? "LULUS AMBANG BATAS (PG)" : "BELUM LULUS AMBANG BATAS"}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold ${
                  attempt.integrityStatus === "CLEAN"
                    ? "bg-white/15 text-emerald-200"
                    : attempt.integrityStatus === "WARNING"
                    ? "bg-amber-400/20 text-amber-200"
                    : "bg-red-500/30 text-red-100"
                }`}
              >
                {attempt.integrityStatus === "CLEAN" ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5" />
                )}
                {attempt.integrityStatus === "CLEAN"
                  ? "Integritas Terverifikasi Bersih"
                  : `Anti-Cheat: ${attempt.violationCount} Peringatan`}
              </span>
            </div>

            <p className="text-sm text-white/85 leading-relaxed max-w-2xl">
              {attempt.isPassedPg
                ? "Selamat! Ketiga subtes (TWK, TIU, dan TKP) telah memenuhi nilai ambang batas KepmenPANRB No. 674/2026."
                : "Minimal satu subtes masih di bawah ambang batas resmi. Pelajari analisis sub-materi di bawah untuk menaikkan skor di percobaan berikutnya."}
              {attempt.autoSubmitReason === "VIOLATION_LIMIT" &&
                " (Catatan: Ujian dihentikan otomatis karena mencapai batas pelanggaran anti-kecurangan.)"}
              {attempt.autoSubmitReason === "TIMEOUT" &&
                " (Catatan: Ujian diselesaikan otomatis saat waktu habis.)"}
            </p>
          </div>

          <div className="shrink-0 text-left md:text-right">
            <p className="text-xs uppercase tracking-wider text-white/70 font-semibold">
              Total Skor SKD
            </p>
            <p className="font-mono text-4xl sm:text-5xl font-extrabold tabular-nums">
              {attempt.scoreTotal}
              <span className="text-lg font-semibold text-white/60">/{maxTotal}</span>
            </p>
            <p className="text-xs text-white/75 mt-1 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formatDuration(attempt.durationUsedSec)}
            </p>
          </div>
        </div>
      </section>

      {/* 3 Subtest Score Cards */}
      <section className="grid sm:grid-cols-3 gap-4">
        {[
          {
            code: "TWK",
            name: "Tes Wawasan Kebangsaan",
            score: attempt.scoreTwk,
            pg: attempt.pgTwk,
            max: maxTwk,
            passed: attempt.passedTwk,
            barColor: "bg-red-600",
          },
          {
            code: "TIU",
            name: "Tes Intelegensia Umum",
            score: attempt.scoreTiu,
            pg: attempt.pgTiu,
            max: maxTiu,
            passed: attempt.passedTiu,
            barColor: "bg-blue-600",
          },
          {
            code: "TKP",
            name: "Tes Karakteristik Pribadi",
            score: attempt.scoreTkp,
            pg: attempt.pgTkp,
            max: maxTkp,
            passed: attempt.passedTkp,
            barColor: "bg-teal-600",
          },
        ].map((card) => {
          const pct = Math.min(100, Math.round((card.score / card.max) * 100));
          return (
            <div key={card.code} className="surface-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {card.code}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                    card.passed
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                  }`}
                >
                  {card.passed ? `Lulus ≥ ${card.pg}` : `Kurang ${card.pg - card.score} poin`}
                </span>
              </div>
              <div>
                <p className="font-mono text-3xl font-extrabold text-navy-900 dark:text-white">
                  {card.score}
                  <span className="text-sm font-semibold text-slate-400">/{card.max}</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{card.name}</p>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${card.barColor}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </section>

      {/* Anti-Cheat Violation Log (if any) */}
      {violations.length > 0 && (
        <section className="surface-card rounded-2xl p-5 space-y-3">
          <button
            type="button"
            onClick={() => setShowViolations((v) => !v)}
            className="w-full flex items-center justify-between text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600" />
              <div>
                <h2 className="text-sm font-bold text-navy-900 dark:text-white">
                  Log Pengawasan Anti-Kecurangan ({violations.length} catatan)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Klik untuk melihat rincian waktu &amp; jenis aktivitas yang terdeteksi
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-navy-900 dark:text-sky-400">
              {showViolations ? "Tutup" : "Lihat Log"}
            </span>
          </button>

          {showViolations && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              {violations.map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl bg-slate-50 dark:bg-slate-900/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {VIOLATION_META[v.type]?.label || v.type}
                    </span>
                    {v.questionIndex && (
                      <span className="text-slate-500 ml-2">· Soal #{v.questionIndex}</span>
                    )}
                    {v.detail && <p className="text-slate-500 mt-0.5">{v.detail}</p>}
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {new Date(v.createdAt).toLocaleTimeString("id-ID")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Sub-Materi Accuracy Breakdown */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-navy-900 dark:text-white">
              Analisis Akurasi per Sub-Materi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Diurutkan dari sub-materi terlemah agar Anda langsung tahu fokus belajar berikutnya.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3.5">
          {subMateriStats.map((item) => (
            <div
              key={`${item.kat}-${item.sub}`}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {item.kat}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                    {item.sub}
                  </span>
                </div>
                <span className="font-mono text-xs font-extrabold text-navy-900 dark:text-sky-300 shrink-0">
                  {item.accuracyPercent}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    item.accuracyPercent >= 75
                      ? "bg-emerald-600"
                      : item.accuracyPercent >= 50
                      ? "bg-amber-500"
                      : "bg-crimson-600"
                  }`}
                  style={{ width: `${item.accuracyPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  Skor {item.pointsEarned}/{item.maxPoints} ({item.total} soal)
                </span>
                <Link
                  href={`/latihan?kat=${item.kat}&sub=${encodeURIComponent(item.sub)}`}
                  className="inline-flex items-center gap-1 font-bold text-navy-900 dark:text-sky-400 hover:underline no-print"
                >
                  <span>Latih</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Full 110-Question Discussion & Review */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-navy-900 dark:text-white">
            Pembahasan Lengkap ({filteredQuestions.length} Soal)
          </h2>

          <div className="flex flex-wrap gap-1.5 no-print">
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "WRONG", label: "Salah / TKP <4" },
                { id: "CORRECT", label: "Benar / TKP 5" },
                { id: "FLAGGED", label: "Ragu-Ragu" },
                { id: "UNANSWERED", label: "Kosong" },
                { id: "TWK", label: "TWK" },
                { id: "TIU", label: "TIU" },
                { id: "TKP", label: "TKP" },
              ] as Array<{ id: ReviewFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  filter === tab.id
                    ? "bg-navy-900 text-white border-navy-900 dark:bg-sky-500 dark:text-slate-950"
                    : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredQuestions.map((q) => {
            const isTkp = q.kat === "TKP";
            const bestTkpKey =
              isTkp && q.s
                ? OPTION_KEYS.reduce(
                    (b, k) => ((q.s![k] ?? 0) > (q.s![b] ?? 0) ? k : b),
                    "A" as OptionKey
                  )
                : null;

            return (
              <article key={q.id} className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-navy-900 dark:text-white">
                      No. {q.index}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {q.kat} · {q.sub}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-extrabold ${
                        q.pointsEarned === 5
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : q.pointsEarned >= 3
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                      }`}
                    >
                      +{q.pointsEarned} poin
                    </span>
                    {q.isFlagged && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600">
                        <Flag className="w-3 h-3" /> Ragu
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 no-print">
                    {q.timeSpentSec > 0 && (
                      <span className="font-mono text-[11px] text-slate-400">
                        {q.timeSpentSec}d
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleBookmark(q.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                        q.isBookmarked
                          ? "border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:border-amber-700 dark:text-amber-300"
                          : "border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      {q.isBookmarked ? (
                        <BookmarkCheck className="w-3.5 h-3.5" />
                      ) : (
                        <Bookmark className="w-3.5 h-3.5" />
                      )}
                      <span>{q.isBookmarked ? "Tersimpan" : "Bookmark"}</span>
                    </button>
                  </div>
                </div>

                <p className="text-sm sm:text-[15px] leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-line font-medium">
                  {q.q}
                </p>

                {q.pre && (
                  <pre className="figural-pre rounded-xl bg-slate-100 dark:bg-slate-900 p-3.5 text-slate-900 dark:text-slate-100">
                    {q.pre}
                  </pre>
                )}

                <div className="space-y-2">
                  {OPTION_KEYS.map((opt) => {
                    const isPicked = q.selectedOption === opt;
                    const isBest = isTkp ? opt === bestTkpKey : opt === q.k;
                    return (
                      <div
                        key={opt}
                        className={`rounded-xl px-3.5 py-2.5 text-sm flex items-start justify-between gap-2 border ${
                          isBest
                            ? "border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 font-semibold text-emerald-950 dark:text-emerald-100"
                            : isPicked
                            ? "border-red-400 bg-red-50/70 dark:bg-red-950/40 text-red-950 dark:text-red-100"
                            : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <span>
                          <strong className="font-mono mr-2">{opt}.</strong>
                          {q.o[opt]}
                          {isPicked && (
                            <span className="ml-2 text-[11px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-900/10 dark:bg-white/10">
                              Jawaban Anda
                            </span>
                          )}
                        </span>
                        {isTkp && q.s && (
                          <span className="font-mono text-xs font-extrabold shrink-0">
                            +{q.s[opt]}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Pembahasan
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                    {q.p}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
