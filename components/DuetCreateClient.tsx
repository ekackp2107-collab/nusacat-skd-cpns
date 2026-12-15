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
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-up">
      <div className="flex items-center gap-3">
        <Link
          href="/duet"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900 dark:text-white">
            Buat Room Duet Baru
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Konfigurasikan format CAT dan aturan acak soal anti-contek.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="surface-card rounded-2xl p-5 sm:p-7 space-y-6">
        <div>
          <label
            htmlFor="duet-title"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2"
          >
            Nama Room Duet
          </label>
          <input
            id="duet-title"
            type="text"
            required
            minLength={3}
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Misal: Duet Tryout Pejuang Kemenkeu"
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-navy-900"
          />
        </div>

        {/* Format Ujian */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2.5">
            Format Ujian CAT
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFormat("STANDARD_110")}
              className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
                format === "STANDARD_110"
                  ? "border-navy-900 bg-navy-50 dark:border-sky-400 dark:bg-sky-950/40"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40"
              }`}
            >
              <p className="text-sm font-extrabold text-navy-900 dark:text-white">
                Standar CAT Penuh (Default)
              </p>
              <p className="font-mono text-xs text-slate-600 dark:text-slate-300 mt-1">
                110 Soal · 100 Menit
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                30 TWK · 35 TIU · 45 TKP (sesuai BKN asli)
              </p>
            </button>

            <button
              type="button"
              onClick={() => setFormat("SPRINT_55")}
              className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
                format === "SPRINT_55"
                  ? "border-navy-900 bg-navy-50 dark:border-sky-400 dark:bg-sky-950/40"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40"
              }`}
            >
              <p className="text-sm font-extrabold text-navy-900 dark:text-white">
                Sprint Duet Cepat
              </p>
              <p className="font-mono text-xs text-slate-600 dark:text-slate-300 mt-1">
                55 Soal · 50 Menit
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                15 TWK · 18 TIU · 22 TKP (setengah durasi)
              </p>
            </button>
          </div>
        </div>

        {/* Mode Acak Soal */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2.5">
            Mode Acak Soal Anti-Contek
          </label>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setRandomMode("DIFFERENT_RANDOM_PER_USER")}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
                randomMode === "DIFFERENT_RANDOM_PER_USER"
                  ? "border-emerald-600 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/30"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-navy-900 dark:text-white inline-flex items-center gap-1.5">
                  <Shuffle className="w-4 h-4 text-emerald-600" />
                  Soal Acak Berbeda per Peserta (Rekomendasi)
                </span>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-600 text-white">
                  Anti-Contek
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                Setiap peserta mendapat set soal independen dari 1.100+ bank soal dengan kuota
                subtes wajib sama. Mustahil saling menyontek meski duduk bersebelahan!
              </p>
            </button>

            <button
              type="button"
              onClick={() => setRandomMode("SAME_SET_SHUFFLED")}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
                randomMode === "SAME_SET_SHUFFLED"
                  ? "border-navy-900 bg-navy-50 dark:border-sky-400 dark:bg-sky-950/40"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40"
              }`}
            >
              <p className="text-sm font-extrabold text-navy-900 dark:text-white">
                Set Soal Sama, Urutan Nomor &amp; Opsi A–E Diacak
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                Semua peserta mengerjakan butir soal yang sama persis, namun nomor urut dan posisi
                opsi A–E diacak berbeda untuk tiap peserta.
              </p>
            </button>
          </div>
        </div>

        {/* Max Participants */}
        <div>
          <label
            htmlFor="duet-max"
            className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2"
          >
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              Maksimal Peserta
            </span>
            <span className="font-mono text-sm text-navy-900 dark:text-sky-300">
              {maxParticipants} Orang {maxParticipants === 2 ? "(Duet 1v1)" : "(Grup Mini)"}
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
          <div className="flex justify-between font-mono text-[11px] text-slate-400 mt-1">
            <span>2 (1v1)</span>
            <span>4</span>
            <span>6</span>
            <span>8</span>
            <span>10 (Grup)</span>
          </div>
        </div>

        {/* Anti-cheat strict toggle */}
        <label className="flex items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Pengawasan Anti-Kecurangan Ketat
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Auto-submit pada pelanggaran ke-5 &amp; tampilkan lencana integritas di Papan Skor
                Duet.
              </p>
            </div>
          </div>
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
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-crimson-600 hover:bg-crimson-700 disabled:opacity-60 text-white font-extrabold text-sm sm:text-base shadow-sm cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Membuat Room...</span>
            </>
          ) : (
            <>
              <Swords className="w-5 h-5" />
              <span>Buat Room &amp; Dapatkan Kode Undangan</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
