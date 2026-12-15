"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Trophy,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  Clock,
  BookOpen,
  RefreshCw,
  Loader2,
  Swords,
} from "lucide-react";

interface LeaderboardEntry {
  userId: string;
  name: string;
  targetInstansi: string | null;
  isHost: boolean;
  isMe: boolean;
  answeredCount: number;
  violationCount: number;
  integrityStatus: "CLEAN" | "WARNING" | "FLAGGED";
  attemptId: string | null;
  attemptStatus: "WAITING" | "IN_PROGRESS" | "SUBMITTED";
  scores: {
    twk: number;
    tiu: number;
    tkp: number;
    total: number;
    isPassedPg: boolean;
    durationUsedSec: number;
    autoSubmitReason: string | null;
  } | null;
}

interface DuetResultPayload {
  room: {
    code: string;
    title: string;
    status: "WAITING" | "IN_PROGRESS" | "FINISHED";
    randomMode: string;
    totalQuestions: number;
    durationSeconds: number;
    myAttemptId: string | null;
    myAttemptStatus: string | null;
  };
  leaderboard: LeaderboardEntry[];
}

function fmtTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${String(s).padStart(2, "0")}d`;
}

export function DuetResultClient({ roomCode }: { roomCode: string }) {
  const [data, setData] = useState<DuetResultPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/duet/rooms/${roomCode}`, { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [roomCode]);

  useEffect(() => {
    load();
    const id = setInterval(load, 4000);
    return () => clearInterval(id);
  }, [load]);

  if (loading || !data) {
    return (
      <div className="py-20 flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-navy-900 dark:text-sky-400" />
        <p className="text-sm text-slate-500">Memuat Papan Skor Duet {roomCode}...</p>
      </div>
    );
  }

  const { room, leaderboard } = data;
  const stillRunning = leaderboard.some((p) => p.attemptStatus === "IN_PROGRESS");

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl bg-navy-900 text-white p-6 sm:p-7 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-extrabold tracking-widest px-2.5 py-1 rounded bg-amber-400 text-navy-950">
              {room.code}
            </span>
            <span className="text-xs font-semibold text-slate-300">
              {room.status === "FINISHED" ? "Semua Peserta Selesai" : "Menunggu Peserta Lain Selesai..."}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold">{room.title}</h1>
          <p className="text-xs text-slate-300">
            Urutan peringkat resmi: (1) Lulus PG diutamakan → (2) Total Skor → (3) TKP → TIU → TWK →
            (4) Durasi tercepat.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          {room.myAttemptId && room.myAttemptStatus === "SUBMITTED" && (
            <Link
              href={`/hasil/${room.myAttemptId}`}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white hover:bg-slate-100 text-navy-950 text-xs sm:text-sm font-extrabold"
            >
              <BookOpen className="w-4 h-4" />
              <span>Pembahasan {room.totalQuestions} Soal Saya</span>
            </Link>
          )}
          <Link
            href="/duet/buat"
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold"
          >
            <Swords className="w-4 h-4" />
            <span>Duet Lagi</span>
          </Link>
        </div>
      </section>

      {stillRunning && (
        <div className="rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-4 py-3 text-xs sm:text-sm text-blue-900 dark:text-blue-200 flex items-center justify-between gap-3">
          <span>
            Sebagian peserta masih mengerjakan ujian. Papan skor diperbarui otomatis setiap 4 detik.
          </span>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1 font-bold hover:underline shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Segarkan
          </button>
        </div>
      )}

      {/* Responsive Head-to-Head Ranking Cards / Table */}
      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-navy-900 dark:text-white">
          Papan Skor Head-to-Head
        </h2>

        {/* Mobile Stacked Cards (< md) */}
        <div className="md:hidden space-y-3">
          {leaderboard.map((p, idx) => (
            <div
              key={p.userId}
              className={`surface-card rounded-2xl p-4 space-y-3 ${
                p.isMe ? "ring-2 ring-navy-900 dark:ring-sky-400" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-8 w-8 rounded-lg font-mono text-sm font-extrabold flex items-center justify-center shrink-0 ${
                      idx === 0 && p.attemptStatus === "SUBMITTED"
                        ? "bg-amber-400 text-navy-950"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-navy-900 dark:text-white truncate">
                      {p.name} {p.isMe && "(Anda)"}
                    </p>
                    <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                      {p.integrityStatus === "CLEAN" ? (
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <ShieldAlert className="w-3 h-3 text-amber-600" />
                      )}
                      {p.integrityStatus === "CLEAN"
                        ? "Integritas Bersih"
                        : `${p.violationCount} peringatan`}
                    </span>
                  </div>
                </div>

                {p.scores ? (
                  <span className="font-mono text-xl font-extrabold text-navy-900 dark:text-white">
                    {p.scores.total}
                  </span>
                ) : (
                  <span className="font-mono text-xs font-bold text-blue-600">
                    {p.answeredCount}/{room.totalQuestions}
                  </span>
                )}
              </div>

              {p.scores ? (
                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center font-mono text-xs">
                  <div>
                    <p className="text-[10px] text-slate-400">TWK</p>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{p.scores.twk}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">TIU</p>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{p.scores.tiu}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">TKP</p>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{p.scores.tkp}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Durasi</p>
                    <p className="font-bold text-slate-800 dark:text-slate-100">
                      {fmtTime(p.scores.durationUsedSec)}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Sedang mengerjakan ujian...</p>
              )}

              {p.scores && (
                <div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold ${
                      p.scores.isPassedPg
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                    }`}
                  >
                    {p.scores.isPassedPg ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5" />
                    )}
                    {p.scores.isPassedPg ? "LULUS PG" : "BELUM LULUS PG"}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block surface-card rounded-2xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Rank</th>
                <th className="px-5 py-3.5">Peserta</th>
                <th className="px-4 py-3.5 text-center">TWK</th>
                <th className="px-4 py-3.5 text-center">TIU</th>
                <th className="px-4 py-3.5 text-center">TKP</th>
                <th className="px-4 py-3.5 text-center">Total</th>
                <th className="px-4 py-3.5">Status PG</th>
                <th className="px-4 py-3.5">Durasi</th>
                <th className="px-4 py-3.5">Integritas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {leaderboard.map((p, idx) => (
                <tr
                  key={p.userId}
                  className={p.isMe ? "bg-navy-50/60 dark:bg-sky-950/25" : ""}
                >
                  <td className="px-5 py-4 font-mono font-extrabold">
                    <span className="inline-flex items-center gap-1.5">
                      {idx === 0 && p.attemptStatus === "SUBMITTED" && (
                        <Trophy className="w-4 h-4 text-amber-500" />
                      )}
                      #{idx + 1}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-bold text-navy-900 dark:text-white">
                      {p.name} {p.isMe && <span className="text-xs text-slate-400">(Anda)</span>}
                    </p>
                    {p.targetInstansi && (
                      <p className="text-xs text-slate-500">{p.targetInstansi}</p>
                    )}
                  </td>
                  <td className="px-4 py-4 text-center font-mono font-bold">
                    {p.scores ? p.scores.twk : "—"}
                  </td>
                  <td className="px-4 py-4 text-center font-mono font-bold">
                    {p.scores ? p.scores.tiu : "—"}
                  </td>
                  <td className="px-4 py-4 text-center font-mono font-bold">
                    {p.scores ? p.scores.tkp : "—"}
                  </td>
                  <td className="px-4 py-4 text-center font-mono text-base font-extrabold text-navy-900 dark:text-white">
                    {p.scores ? p.scores.total : `${p.answeredCount}/${room.totalQuestions}`}
                  </td>
                  <td className="px-4 py-4">
                    {p.scores ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${
                          p.scores.isPassedPg
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                        }`}
                      >
                        {p.scores.isPassedPg ? "LULUS PG" : "TIDAK LULUS"}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-blue-600">Mengerjakan...</span>
                    )}
                  </td>
                  <td className="px-4 py-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {p.scores ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {fmtTime(p.scores.durationUsedSec)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-4 text-xs">
                    {p.integrityStatus === "CLEAN" ? (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                        <ShieldCheck className="w-4 h-4" /> Bersih
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400">
                        <ShieldAlert className="w-4 h-4" /> {p.violationCount}x
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
