"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Swords, ShieldAlert, XCircle, Users, RefreshCw, Loader2 } from "lucide-react";
import { VIOLATION_META } from "@/lib/constants";
import { useToast } from "../ToastProvider";

interface AdminDuetRoomRow {
  id: string;
  code: string;
  title: string;
  status: "WAITING" | "IN_PROGRESS" | "FINISHED";
  randomMode: string;
  totalQuestions: number;
  maxParticipants: number;
  createdAt: string;
  host: { name: string; email: string };
  participants: Array<{
    id: string;
    answeredCount: number;
    violationCount: number;
    user: { name: string; email: string };
    attempt: {
      status: string;
      scoreTotal: number;
      isPassedPg: boolean;
      integrityStatus: string;
    } | null;
  }>;
}

interface AdminViolationRow {
  id: string;
  type: string;
  severity: string;
  detail: string | null;
  questionIndex: number | null;
  createdAt: string;
  user: { name: string; email: string };
  attempt: {
    id: string;
    mode: string;
    status: string;
    violationCount: number;
    integrityStatus: string;
    duetRoom: { code: string } | null;
  };
}

export function AdminDuetClient() {
  const { toast } = useToast();
  const [tab, setTab] = useState<"rooms" | "violations">("rooms");
  const [rooms, setRooms] = useState<AdminDuetRoomRow[]>([]);
  const [violations, setViolations] = useState<AdminViolationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/duet", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) {
        setRooms(json.rooms ?? []);
        setViolations(json.recentViolations ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const closeRoom = async (roomId: string, code: string) => {
    const res = await fetch("/api/admin/duet", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId }),
    });
    if (res.ok) {
      toast({ title: `Room ${code} telah ditutup & diselesaikan`, variant: "info" });
      load();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">
            Monitor Duet Room &amp; Log Anti-Kecurangan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Pantau seluruh room duet aktif/selesai serta catatan pengawasan integritas peserta.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Segarkan Data
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("rooms")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border cursor-pointer ${
            tab === "rooms"
              ? "bg-navy-900 text-white border-navy-900"
              : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
          }`}
        >
          <Swords className="w-4 h-4" />
          <span>Duet Room ({rooms.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("violations")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border cursor-pointer ${
            tab === "violations"
              ? "bg-crimson-600 text-white border-crimson-600"
              : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Log Anti-Cheat ({violations.length})</span>
        </button>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-navy-900 dark:text-sky-400" />
        </div>
      ) : tab === "rooms" ? (
        rooms.length === 0 ? (
          <div className="surface-card rounded-2xl p-10 text-center text-sm text-slate-500">
            Belum ada room duet yang dibuat.
          </div>
        ) : (
          <div className="space-y-3">
            {rooms.map((r) => (
              <div key={r.id} className="surface-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded bg-navy-900 text-white">
                      {r.code}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        r.status === "IN_PROGRESS"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                          : r.status === "WAITING"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      }`}
                    >
                      {r.status}
                    </span>
                    <span className="text-sm font-extrabold text-navy-900 dark:text-white">
                      {r.title}
                    </span>
                  </div>

                  {r.status !== "FINISHED" && (
                    <button
                      type="button"
                      onClick={() => closeRoom(r.id, r.code)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-crimson-600 dark:text-red-400 border border-red-200 dark:border-red-900 text-xs font-bold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Tutup &amp; Selesaikan
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span>Host: {r.host.name}</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {r.participants.length}/{r.maxParticipants} peserta
                  </span>
                  <span>{r.totalQuestions} soal</span>
                  <span>{new Date(r.createdAt).toLocaleString("id-ID")}</span>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {r.participants.map((p) => (
                    <span
                      key={p.id}
                      className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold"
                    >
                      {p.user.name} ·{" "}
                      {p.attempt?.status === "SUBMITTED"
                        ? `Skor ${p.attempt.scoreTotal}`
                        : `${p.answeredCount}/${r.totalQuestions}`}
                      {p.violationCount > 0 && ` · ⚠ ${p.violationCount}`}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      ) : violations.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center text-sm text-slate-500">
          Belum ada catatan pelanggaran anti-kecurangan. Semua sesi berjalan bersih!
        </div>
      ) : (
        <div className="space-y-2.5">
          {violations.map((v) => (
            <div
              key={v.id}
              className="surface-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      v.severity === "HIGH"
                        ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                    }`}
                  >
                    {VIOLATION_META[v.type]?.label || v.type}
                  </span>
                  <span className="text-xs font-bold text-navy-900 dark:text-white">
                    {v.user.name}
                  </span>
                  <span className="text-[11px] text-slate-500">({v.user.email})</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {v.detail || "-"}
                  {v.questionIndex ? ` · Soal #${v.questionIndex}` : ""}
                  {v.attempt.duetRoom ? ` · Duet ${v.attempt.duetRoom.code}` : ` · ${v.attempt.mode}`}
                </p>
              </div>
              <div className="text-left sm:text-right font-mono text-[11px] text-slate-500 shrink-0">
                <p className="font-bold text-slate-700 dark:text-slate-300">
                  Total strike: {v.attempt.violationCount} ({v.attempt.integrityStatus})
                </p>
                <p>{new Date(v.createdAt).toLocaleString("id-ID")}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
