"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  Link2,
  CheckCircle2,
  Clock,
  Crown,
  Play,
  LogOut,
  Users,
  ShieldCheck,
  Loader2,
  Shuffle,
} from "lucide-react";
import { useToast } from "./ToastProvider";

interface LobbyResponse {
  room: {
    id: string;
    code: string;
    title: string;
    status: "WAITING" | "IN_PROGRESS" | "FINISHED";
    randomMode: "DIFFERENT_RANDOM_PER_USER" | "SAME_SET_SHUFFLED";
    totalQuestions: number;
    durationSeconds: number;
    maxParticipants: number;
    antiCheatStrict: boolean;
    hostName: string;
    isHost: boolean;
    isMember: boolean;
    myAttemptId: string | null;
    myAttemptStatus: string | null;
  };
  participants: Array<{
    userId: string;
    name: string;
    targetInstansi: string | null;
    isHost: boolean;
    isMe: boolean;
    isReady: boolean;
  }>;
}

export function DuetLobbyClient({ roomCode }: { roomCode: string }) {
  const router = useRouter();
  const { toast } = useToast();

  const [data, setData] = useState<LobbyResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [starting, setStarting] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [redirectAttemptId, setRedirectAttemptId] = useState<string | null>(null);

  const fetchLobby = useCallback(async () => {
    try {
      const res = await fetch(`/api/duet/rooms/${roomCode}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Room tidak ditemukan.");
        setLoading(false);
        return;
      }

      const payload = json as LobbyResponse;
      setData(payload);
      setLoading(false);

      if (payload.room.status === "FINISHED") {
        router.replace(`/duet/${payload.room.code}/hasil`);
        return;
      }

      if (payload.room.status === "IN_PROGRESS" && payload.room.myAttemptId) {
        if (payload.room.myAttemptStatus === "SUBMITTED") {
          router.replace(`/duet/${payload.room.code}/hasil`);
        } else if (countdown === null) {
          setRedirectAttemptId(payload.room.myAttemptId);
          setCountdown(3);
        }
      }
    } catch {
      // silent retry
    }
  }, [countdown, roomCode, router]);

  // Initial fetch + 2-second live polling
  useEffect(() => {
    fetchLobby();
    const id = setInterval(fetchLobby, 2000);
    return () => clearInterval(id);
  }, [fetchLobby]);

  // Auto-join if user opens invite link directly while room is WAITING
  useEffect(() => {
    if (!data || data.room.isMember || data.room.status !== "WAITING" || joining) return;
    setJoining(true);
    fetch("/api/duet/rooms/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: roomCode }),
    })
      .then(() => fetchLobby())
      .finally(() => setJoining(false));
  }, [data, fetchLobby, joining, roomCode]);

  // Synchronized 3-2-1 Countdown before jumping into CAT exam room
  useEffect(() => {
    if (countdown === null || !redirectAttemptId) return;
    if (countdown <= 0) {
      router.replace(`/ujian/${redirectAttemptId}`);
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(timer);
  }, [countdown, redirectAttemptId, router]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: `${label} disalin!`, variant: "success" });
    } catch {
      toast({ title: "Salin manual: " + text, variant: "info" });
    }
  };

  const handleToggleReady = async () => {
    const res = await fetch(`/api/duet/rooms/${roomCode}/ready`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle" }),
    });
    if (res.ok) fetchLobby();
  };

  const handleLeave = async () => {
    const res = await fetch(`/api/duet/rooms/${roomCode}/ready`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "leave" }),
    });
    if (res.ok) {
      toast({ title: "Keluar dari Room Duet", variant: "info" });
      router.push("/duet");
    }
  };

  const handleStartDuet = async () => {
    setStarting(true);
    try {
      const res = await fetch(`/api/duet/rooms/${roomCode}/start`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Belum bisa memulai", description: json.error, variant: "warning" });
        return;
      }
      if (json.attemptId) {
        setRedirectAttemptId(json.attemptId);
        setCountdown(3);
      } else {
        fetchLobby();
      }
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-navy-900 dark:text-sky-400" />
        <p className="text-sm text-slate-500">Menghubungkan ke Lobby Room {roomCode}...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-md mx-auto surface-card rounded-2xl p-8 text-center space-y-4">
        <p className="text-base font-bold text-navy-900 dark:text-white">{error}</p>
        <button
          type="button"
          onClick={() => router.push("/duet")}
          className="px-4 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-bold cursor-pointer"
        >
          Kembali ke Duet Hub
        </button>
      </div>
    );
  }

  const { room, participants } = data;
  const me = participants.find((p) => p.isMe);
  const readyCount = participants.filter((p) => p.isReady).length;
  const canHostStart = room.isHost && participants.length >= 2 && readyCount >= 2;
  const inviteUrl =
    typeof window !== "undefined" ? `${window.location.origin}/duet/${room.code}` : "";

  return (
    <div className="max-w-3xl mx-auto space-y-6 relative">
      {/* Synchronized 3-2-1 Countdown Overlay */}
      {countdown !== null && (
        <div className="fixed inset-0 z-50 bg-navy-950/92 backdrop-blur-md flex flex-col items-center justify-center text-white p-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-300">
            Ujian Duet CAT Dimulai Dalam
          </p>
          <p className="font-mono text-8xl sm:text-9xl font-extrabold mt-4 animate-pulse">
            {countdown > 0 ? countdown : "GO!"}
          </p>
          <p className="text-sm text-slate-300 mt-4 text-center max-w-md">
            Soal acak proporsional Anda sudah disiapkan. Selamat bertanding secara jujur!
          </p>
        </div>
      )}

      {/* Room Code Banner */}
      <section className="rounded-2xl bg-navy-900 text-white p-6 sm:p-7 shadow-md space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
              Lobby Room Duet · Menunggu Peserta
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold mt-1">{room.title}</h1>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {room.totalQuestions} Soal · {Math.round(room.durationSeconds / 60)} Menit
              </span>
              <span className="inline-flex items-center gap-1">
                <Shuffle className="w-3.5 h-3.5" />
                {room.randomMode === "DIFFERENT_RANDOM_PER_USER"
                  ? "Soal Acak Berbeda (Anti-Contek)"
                  : "Set Sama, Urutan & Opsi Acak"}
              </span>
              {room.antiCheatStrict && (
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Anti-Cheat Ketat
                </span>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/15 px-5 py-3 text-center shrink-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
              Kode Room
            </p>
            <p className="font-mono text-2xl sm:text-3xl font-extrabold tracking-[0.22em] text-amber-300 mt-0.5">
              {room.code}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => copyText(room.code, "Kode Room")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Salin Kode</span>
          </button>
          <button
            type="button"
            onClick={() => copyText(inviteUrl, "Link Undangan")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-navy-950 text-xs font-extrabold cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Salin Link Undangan</span>
          </button>
        </div>
      </section>

      {/* Participants Live List */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-navy-900 dark:text-white inline-flex items-center gap-2">
            <Users className="w-5 h-5 text-navy-700 dark:text-sky-400" />
            <span>
              Peserta di Lobby ({participants.length}/{room.maxParticipants})
            </span>
          </h2>
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {readyCount} Siap
          </span>
        </div>

        <div className="space-y-2.5">
          {participants.map((p) => (
            <div
              key={p.userId}
              className="rounded-xl border border-slate-200 dark:border-slate-700/80 p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-navy-900 dark:text-white truncate">
                    {p.name} {p.isMe && <span className="text-xs text-slate-400">(Anda)</span>}
                  </p>
                  {p.isHost && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      <Crown className="w-3 h-3" /> Host
                    </span>
                  )}
                </div>
                {p.targetInstansi && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    Target: {p.targetInstansi}
                  </p>
                )}
              </div>

              <span
                className={`px-3 py-1 rounded-lg text-xs font-bold shrink-0 ${
                  p.isReady
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                {p.isReady ? "Siap" : "Belum Siap"}
              </span>
            </div>
          ))}
        </div>

        {/* Lobby Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          {!room.isHost && me && (
            <button
              type="button"
              onClick={handleToggleReady}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl font-extrabold text-sm cursor-pointer transition-colors ${
                me.isReady
                  ? "bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  : "bg-emerald-700 hover:bg-emerald-800 text-white"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{me.isReady ? "Batalkan Siap" : "Tandai Saya Siap"}</span>
            </button>
          )}

          {room.isHost && (
            <button
              id="host-start-duet-btn"
              type="button"
              disabled={!canHostStart || starting}
              onClick={handleStartDuet}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-crimson-600 hover:bg-crimson-700 disabled:opacity-45 text-white font-extrabold text-sm shadow-sm cursor-pointer"
            >
              {starting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memulai Serentak...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {participants.length < 2
                      ? "Menunggu Minimal 2 Peserta..."
                      : readyCount < 2
                      ? "Menunggu Minimal 2 Peserta Siap..."
                      : "Mulai Duet Sekarang"}
                  </span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleLeave}
            className="inline-flex items-center justify-center gap-1.5 py-3.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{room.isHost ? "Bubarkan Room" : "Keluar"}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
