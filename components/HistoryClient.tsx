"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  Clock,
  ArrowRight,
  Swords,
} from "lucide-react";

export interface HistoryAttemptItem {
  id: string;
  mode: "TRYOUT_PAKET" | "TRYOUT_ACAK" | "DUET";
  title: string;
  duetRoomCode: string | null;
  totalQuestions: number;
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  scoreTotal: number;
  isPassedPg: boolean;
  durationUsedSec: number;
  violationCount: number;
  integrityStatus: "CLEAN" | "WARNING" | "FLAGGED";
  submittedAt: string;
}

type HistoryFilter = "ALL" | "TRYOUT_PAKET" | "TRYOUT_ACAK" | "DUET" | "PASSED" | "FAILED";

export function HistoryClient({ attempts }: { attempts: HistoryAttemptItem[] }) {
  const [filter, setFilter] = useState<HistoryFilter>("ALL");

  const filtered = useMemo(() => {
    return attempts.filter((a) => {
      if (filter === "PASSED") return a.isPassedPg;
      if (filter === "FAILED") return !a.isPassedPg;
      if (filter === "TRYOUT_PAKET" || filter === "TRYOUT_ACAK" || filter === "DUET") {
        return a.mode === filter;
      }
      return true;
    });
  }, [attempts, filter]);

  // Chronological chart data (last 12 attempts, oldest -> newest)
  const chartPoints = useMemo(() => {
    return [...attempts].slice(0, 12).reverse();
  }, [attempts]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-navy-700 dark:text-sky-400">
          Evaluasi Berkelanjutan
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-1">
          Riwayat Tryout &amp; Tren Skor ({attempts.length})
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Pantau perkembangan skor TWK, TIU, TKP, serta status integritas seluruh sesi Tryout dan
          Duet Room Anda.
        </p>
      </div>

      {/* SVG Score Trend Chart */}
      {chartPoints.length >= 2 && (
        <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-navy-900 dark:text-white inline-flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Grafik Tren Total Skor ({chartPoints.length} Sesi Terakhir)</span>
            </h2>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Garis putus: 311 (Akumulasi PG Umum)
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 640 210"
              className="w-full min-w-[320px] h-48 sm:h-52"
              role="img"
              aria-label="Grafik tren skor tryout SKD CPNS"
            >
              {/* Horizontal reference lines */}
              {[100, 200, 311, 400, 550].map((val) => {
                const y = 180 - (val / 550) * 155;
                const isPg = val === 311;
                return (
                  <g key={val}>
                    <line
                      x1="40"
                      x2="620"
                      y1={y}
                      y2={y}
                      stroke={isPg ? "#059669" : "currentColor"}
                      strokeOpacity={isPg ? 0.55 : 0.12}
                      strokeDasharray={isPg ? "5 4" : undefined}
                      strokeWidth={isPg ? 1.5 : 1}
                    />
                    <text
                      x="34"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Polyline */}
              <polyline
                fill="none"
                stroke="#0F2942"
                className="dark:stroke-sky-400"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chartPoints
                  .map((pt, idx) => {
                    const x =
                      chartPoints.length === 1
                        ? 330
                        : 55 + (idx / (chartPoints.length - 1)) * 550;
                    const y = 180 - (Math.min(550, pt.scoreTotal) / 550) * 155;
                    return `${x},${y}`;
                  })
                  .join(" ")}
              />

              {/* Data Nodes */}
              {chartPoints.map((pt, idx) => {
                const x =
                  chartPoints.length === 1
                    ? 330
                    : 55 + (idx / (chartPoints.length - 1)) * 550;
                const y = 180 - (Math.min(550, pt.scoreTotal) / 550) * 155;
                return (
                  <g key={pt.id}>
                    <circle
                      cx={x}
                      cy={y}
                      r="5.5"
                      fill={pt.isPassedPg ? "#059669" : "#C22727"}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x={x}
                      y={y - 10}
                      textAnchor="middle"
                      className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono font-bold"
                    >
                      {pt.scoreTotal}
                    </text>
                    <text
                      x={x}
                      y="198"
                      textAnchor="middle"
                      className="fill-slate-400 text-[9px] font-mono"
                    >
                      #{idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "ALL", label: `Semua (${attempts.length})` },
            { id: "TRYOUT_PAKET", label: "Tryout Paket" },
            { id: "TRYOUT_ACAK", label: "Tryout Acak" },
            { id: "DUET", label: "Duet Room" },
            { id: "PASSED", label: "Lulus PG" },
            { id: "FAILED", label: "Belum Lulus" },
          ] as Array<{ id: HistoryFilter; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              filter === tab.id
                ? "bg-navy-900 text-white border-navy-900 dark:bg-sky-500 dark:text-slate-950"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-base font-bold text-slate-700 dark:text-slate-200">
            Belum ada riwayat pada filter ini
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mulai Tryout CAT atau Duet Room untuk mencatat performa dan tren skor Anda.
          </p>
          <Link
            href="/tryout"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-bold"
          >
            Mulai Tryout Sekarang
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((att) => (
            <div
              key={att.id}
              className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      att.isPassedPg
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                    }`}
                  >
                    {att.isPassedPg ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <XCircle className="w-3 h-3" />
                    )}
                    {att.isPassedPg ? "LULUS PG" : "BELUM LULUS"}
                  </span>

                  <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {att.mode === "DUET"
                      ? `Duet ${att.duetRoomCode || ""}`
                      : att.mode === "TRYOUT_ACAK"
                      ? "Tryout Acak"
                      : "Tryout Paket"}
                  </span>

                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    {att.integrityStatus === "CLEAN" ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                    )}
                    {att.integrityStatus === "CLEAN"
                      ? "Bersih"
                      : `${att.violationCount} peringatan`}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-navy-900 dark:text-white truncate">
                  {att.title}
                </h3>

                <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-2">
                  <span>
                    {new Date(att.submittedAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Clock className="w-3 h-3" />
                    {Math.floor(att.durationUsedSec / 60)}m {att.durationUsedSec % 60}d
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3 font-mono text-xs">
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400">TWK</p>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{att.scoreTwk}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400">TIU</p>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{att.scoreTiu}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400">TKP</p>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{att.scoreTkp}</p>
                  </div>
                  <div className="pl-2 border-l border-slate-200 dark:border-slate-700 text-center">
                    <p className="text-[10px] text-slate-400">TOTAL</p>
                    <p className="text-base font-extrabold text-navy-900 dark:text-white">
                      {att.scoreTotal}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {att.duetRoomCode && (
                    <Link
                      href={`/duet/${att.duetRoomCode}/hasil`}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-crimson-200 dark:border-red-900 text-crimson-600 dark:text-red-400 text-xs font-bold hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>Papan Duet</span>
                    </Link>
                  )}
                  <Link
                    href={`/hasil/${att.id}`}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold"
                  >
                    <span>Pembahasan</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
