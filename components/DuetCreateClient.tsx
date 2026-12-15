"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Swords, Shuffle, ShieldCheck, Loader2, Users } from "lucide-react";
import { useToast } from "./ToastProvider";

export function DuetCreateClient() {
  const router = useRouter();
  const { toast } = useToast();

  const [title, setTitle] = useState("Duet Tryout SKD Malam Ini");
  const [format, setFormat] = useState<"STANDARD_110" | "SPRINT_55">("STANDARD_110");
  const [randomMode, setRandomMode] = useState<
    "DIFFERENT_RANDOM_PER_USER" | "SAME_SET_SHUFFLED"
  >("DIFFERENT_RANDOM_PER_USER");
  const [maxParticipants, setMaxParticipants] = useState(2);
  const [antiCheatStrict, setAntiCheatStrict] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/duet/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          format,
          randomMode,
          maxParticipants,
          antiCheatStrict,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Gagal membuat room", description: data.error, variant: "error" });
        return;
      }
      toast({
        title: `Room ${data.room.code} Berhasil Dibuat!`,
        description: "Bagikan kode 6 karakter atau link undangan ke rekan Anda.",
        variant: "success",
      });
      router.push(`/duet/${data.room.code}`);
    } catch {
      toast({ title: "Koneksi gagal", variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-5 animate-fade-up">
      <div className="flex items-center gap-3">
        <Link
          href="/duet"
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-lg sm:text-xl font-extrabold text-navy-900 dark:text-white">
          Buat Room Duet
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="surface-card rounded-2xl p-4 sm:p-6 space-y-5">
        <div>
          <label
            htmlFor="duet-title"
            className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            Nama Room
          </label>
          <input
            id="duet-title"
            type="text"
            required
            minLength={3}
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-sm font-medium"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            Format
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setFormat("STANDARD_110")}
              className={`text-left p-3 rounded-xl border-2 cursor-pointer ${
                format === "STANDARD_110"
                  ? "border-navy-900 bg-navy-50 dark:border-sky-400 dark:bg-sky-950/40"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <p className="text-xs sm:text-sm font-extrabold text-navy-900 dark:text-white">
                CAT Penuh
              </p>
              <p className="font-mono text-[11px] text-slate-500 mt-0.5">110 soal · 100m</p>
            </button>

            <button
              type="button"
              onClick={() => setFormat("SPRINT_55")}
              className={`text-left p-3 rounded-xl border-2 cursor-pointer ${
                format === "SPRINT_55"
                  ? "border-navy-900 bg-navy-50 dark:border-sky-400 dark:bg-sky-950/40"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <p className="text-xs sm:text-sm font-extrabold text-navy-900 dark:text-white">
                Sprint
              </p>
              <p className="font-mono text-[11px] text-slate-500 mt-0.5">55 soal · 50m</p>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            Acak Soal
          </label>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setRandomMode("DIFFERENT_RANDOM_PER_USER")}
              className={`w-full text-left p-3 rounded-xl border-2 cursor-pointer ${
                randomMode === "DIFFERENT_RANDOM_PER_USER"
                  ? "border-emerald-600 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/30"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <p className="text-xs sm:text-sm font-extrabold text-navy-900 dark:text-white inline-flex items-center gap-1.5">
                <Shuffle className="w-3.5 h-3.5 text-emerald-600" />
                Soal Berbeda per Peserta (Anti-Contek)
              </p>
            </button>

            <button
              type="button"
              onClick={() => setRandomMode("SAME_SET_SHUFFLED")}
              className={`w-full text-left p-3 rounded-xl border-2 cursor-pointer ${
                randomMode === "SAME_SET_SHUFFLED"
                  ? "border-navy-900 bg-navy-50 dark:border-sky-400 dark:bg-sky-950/40"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <p className="text-xs sm:text-sm font-extrabold text-navy-900 dark:text-white">
                Set Soal Sama (Urutan &amp; Opsi Diacak)
              </p>
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="duet-max"
            className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Maks Peserta
            </span>
            <span className="font-mono text-xs text-navy-900 dark:text-sky-300">
              {maxParticipants} Orang
            </span>
          </label>
          <input
            id="duet-max"
            type="range"
            min={2}
            max={10}
            value={maxParticipants}
            onChange={(e) => setMaxParticipants(Number(e.target.value))}
            className="w-full accent-navy-900 cursor-pointer"
          />
        </div>

        <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Anti-Curang Ketat
          </span>
          <input
            type="checkbox"
            checked={antiCheatStrict}
            onChange={(e) => setAntiCheatStrict(e.target.checked)}
            className="h-4 w-4 accent-navy-900"
          />
        </label>

        <button
          id="create-duet-submit-btn"
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-crimson-600 hover:bg-crimson-700 disabled:opacity-60 text-white font-extrabold text-sm cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Swords className="w-4 h-4" />
              <span>Buat Room</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
