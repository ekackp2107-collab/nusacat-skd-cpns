"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookOpenCheck,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Timer,
  SlidersHorizontal,
  Loader2,
  Sparkles,
} from "lucide-react";
import { OPTION_KEYS, SUBMATERI_BY_CATEGORY, type OptionKey } from "@/lib/constants";
import { useToast } from "./ToastProvider";

interface PracticeQuestion {
  id: string;
  externalId: string;
  paket: string | null;
  kat: "TWK" | "TIU" | "TKP";
  sub: string;
  q: string;
  pre: string | null;
  imageUrl: string | null;
  o: Record<OptionKey, string>;
  k: OptionKey | null;
  s: Record<OptionKey, number> | null;
  p: string;
  isBookmarked: boolean;
  bookmarkNote: string;
}

function formatClock(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function PracticeClient() {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const initialKat = (searchParams.get("kat")?.toUpperCase() || "ALL") as
    | "ALL"
    | "TWK"
    | "TIU"
    | "TKP";
  const initialSub = searchParams.get("sub") || "ALL";
  const initialBookmarked = searchParams.get("bookmarked") === "1";

  const [kat, setKat] = useState<"ALL" | "TWK" | "TIU" | "TKP">(
    ["TWK", "TIU", "TKP"].includes(initialKat) ? initialKat : "ALL"
  );
  const [sub, setSub] = useState<string>(initialSub);
  const [limit, setLimit] = useState<number>(20);
  const [bookmarkedOnly, setBookmarkedOnly] = useState<boolean>(initialBookmarked);
  const [timerEnabled, setTimerEnabled] = useState<boolean>(false);

  const [phase, setPhase] = useState<"SETUP" | "PRACTICE">("SETUP");
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, OptionKey>>({});
  const [showExplanation, setShowExplanation] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showSummary, setShowSummary] = useState(false);

  const availableSubs = useMemo(() => {
    if (kat === "ALL") {
      return [
        ...SUBMATERI_BY_CATEGORY.TWK,
        ...SUBMATERI_BY_CATEGORY.TIU,
        ...SUBMATERI_BY_CATEGORY.TKP,
      ];
    }
    return SUBMATERI_BY_CATEGORY[kat];
  }, [kat]);

  useEffect(() => {
    if (sub !== "ALL" && !availableSubs.includes(sub)) {
      setSub("ALL");
    }
  }, [availableSubs, sub]);

  const startSession = useCallback(
    async (opts?: { kat?: string; sub?: string; limit?: number; bookmarked?: boolean }) => {
      setLoading(true);
      try {
        const useKat = opts?.kat ?? kat;
        const useSub = opts?.sub ?? sub;
        const useLimit = opts?.limit ?? limit;
        const useBook = opts?.bookmarked ?? bookmarkedOnly;

        const qs = new URLSearchParams();
        if (useKat !== "ALL") qs.set("kat", useKat);
        if (useSub !== "ALL") qs.set("sub", useSub);
        qs.set("limit", String(useLimit));
        if (useBook) qs.set("bookmarked", "1");

        const res = await fetch(`/api/latihan?${qs.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          toast({ title: "Gagal memuat soal", description: data.error, variant: "error" });
          return;
        }
        if (!data.questions || data.questions.length === 0) {
          toast({
            title: "Soal tidak ditemukan",
            description: useBook
              ? "Anda belum menandai soal (bookmark) untuk filter ini."
              : "Coba ubah filter kategori atau sub-materi.",
            variant: "warning",
          });
          return;
        }

        setQuestions(data.questions);
        setSelectedMap({});
        setCurrentIndex(0);
        setElapsedSec(0);
        setShowSummary(false);
        setShowExplanation(true);
        setPhase("PRACTICE");
      } catch {
        toast({ title: "Koneksi gagal", variant: "error" });
      } finally {
        setLoading(false);
      }
    },
    [bookmarkedOnly, kat, limit, sub, toast]
  );

  // Auto-start if user clicked "Latih Sub-Materi" from Dashboard/Hasil or Bookmark
  useEffect(() => {
    if (searchParams.get("sub") || searchParams.get("bookmarked") === "1") {
      startSession({
        kat: ["TWK", "TIU", "TKP"].includes(initialKat) ? initialKat : "ALL",
        sub: initialSub,
        limit: 20,
        bookmarked: initialBookmarked,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Optional stopwatch
  useEffect(() => {
    if (phase !== "PRACTICE" || !timerEnabled || showSummary) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase, timerEnabled, showSummary]);

  const currentQ = questions[currentIndex];
  const currentSelected = currentQ ? selectedMap[currentQ.id] : undefined;

  const handleSelectOption = (opt: OptionKey) => {
    if (!currentQ) return;
    setSelectedMap((prev) => ({ ...prev, [currentQ.id]: opt }));
  };

  const toggleBookmark = async () => {
    if (!currentQ) return;
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: currentQ.id }),
      });
      const data = await res.json();
      if (!res.ok) return;
      setQuestions((prev) =>
        prev.map((q) => (q.id === currentQ.id ? { ...q, isBookmarked: data.bookmarked } : q))
      );
      toast({
        title: data.bookmarked ? "Ditambahkan ke Bookmark" : "Dihapus dari Bookmark",
        description: data.bookmarked
          ? "Soal sulit ini dapat Anda pelajari ulang di halaman Bookmark."
          : undefined,
        variant: "success",
      });
    } catch {
      toast({ title: "Gagal memperbarui bookmark", variant: "error" });
    }
  };

  // Session stats
  const stats = useMemo(() => {
    let answered = 0;
    let totalPoints = 0;
    let maxPoints = 0;
    let correctCount = 0;
    for (const q of questions) {
      const sel = selectedMap[q.id];
      if (!sel) continue;
      answered++;
      maxPoints += 5;
      if (q.kat === "TKP") {
        const pts = q.s?.[sel] ?? 0;
        totalPoints += pts;
        if (pts >= 4) correctCount++;
      } else {
        if (sel === q.k) {
          totalPoints += 5;
          correctCount++;
        }
      }
    }
    return { answered, totalPoints, maxPoints, correctCount };
  }, [questions, selectedMap]);

  if (phase === "SETUP") {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-up">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
            Mode 1 · Belajar Tanpa Tekanan
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-1">
            Latihan Soal dengan Jawaban &amp; Pembahasan Langsung
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            Pilih subtes, sub-materi spesifik, dan jumlah soal. Begitu Anda memilih opsi A–E,
            kunci jawaban atau bobot TKP 1–5 beserta pembahasan akan langsung muncul.
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 sm:p-7 space-y-6">
          {/* Category Pills */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2.5">
              1. Kategori Subtes
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(["ALL", "TWK", "TIU", "TKP"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setKat(item)}
                  className={`py-3 px-4 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                    kat === item
                      ? "bg-navy-900 text-white border-navy-900 dark:bg-sky-500 dark:border-sky-500 dark:text-slate-950"
                      : "bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-navy-900"
                  }`}
                >
                  {item === "ALL" ? "Semua Subtes" : item}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-materi select */}
          <div>
            <label
              htmlFor="latihan-sub"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2"
            >
              2. Sub-Materi Spesifik
            </label>
            <select
              id="latihan-sub"
              value={sub}
              onChange={(e) => setSub(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-navy-900"
            >
              <option value="ALL">Semua Sub-Materi ({availableSubs.length} topik)</option>
              {availableSubs.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Question Count */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2.5">
              3. Jumlah Soal per Sesi
            </label>
            <div className="grid grid-cols-4 gap-2.5">
              {[10, 20, 30, 50].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setLimit(n)}
                  className={`py-2.5 rounded-xl font-mono text-sm font-bold border transition-colors cursor-pointer ${
                    limit === n
                      ? "bg-navy-900 text-white border-navy-900 dark:bg-sky-500 dark:border-sky-500 dark:text-slate-950"
                      : "bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {n} Soal
                </button>
              ))}
            </div>
          </div>

          {/* Optional switches */}
          <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60">
              <input
                type="checkbox"
                checked={bookmarkedOnly}
                onChange={(e) => setBookmarkedOnly(e.target.checked)}
                className="h-4 w-4 rounded accent-navy-900"
              />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Hanya Soal Bookmark
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Latih ulang soal sulit yang Anda tandai
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60">
              <input
                type="checkbox"
                checked={timerEnabled}
                onChange={(e) => setTimerEnabled(e.target.checked)}
                className="h-4 w-4 rounded accent-navy-900"
              />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Aktifkan Stopwatch Opsional
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Catat kecepatan belajar tanpa batas paksa
                </p>
              </div>
            </label>
          </div>

          <button
            id="start-practice-btn"
            type="button"
            disabled={loading}
            onClick={() => startSession()}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-sm sm:text-base shadow-sm transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Menyiapkan Paket Latihan...</span>
              </>
            ) : (
              <>
                <BookOpenCheck className="w-5 h-5" />
                <span>Mulai Sesi Latihan ({limit} Soal)</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  if (showSummary) {
    const pct = stats.maxPoints > 0 ? Math.round((stats.totalPoints / stats.maxPoints) * 100) : 0;
    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-up">
        <div className="surface-elevated rounded-2xl p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <Sparkles className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">
              Sesi Latihan Selesai!
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Terus ulangi sub-materi yang masih perlu penguatan.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4">
              <p className="font-mono text-2xl font-extrabold text-navy-900 dark:text-white">
                {stats.answered}/{questions.length}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Terjawab</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4">
              <p className="font-mono text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {stats.totalPoints}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Poin ({pct}%)
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4">
              <p className="font-mono text-2xl font-extrabold text-navy-900 dark:text-white">
                {timerEnabled ? formatClock(elapsedSec) : `${stats.correctCount}`}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {timerEnabled ? "Durasi" : "Tepat / ≥4"}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-3">
            <button
              type="button"
              onClick={() => setShowSummary(false)}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Tinjau Kembali Soal
            </button>
            <button
              type="button"
              onClick={() => setPhase("SETUP")}
              className="flex-1 py-3 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Latihan Baru</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQ) return null;

  const isAnswered = Boolean(currentSelected);
  const isTkp = currentQ.kat === "TKP";
  const bestTkpKey = isTkp && currentQ.s
    ? OPTION_KEYS.reduce((best, k) => ((currentQ.s![k] ?? 0) > (currentQ.s![best] ?? 0) ? k : best), "A" as OptionKey)
    : null;

  const earnedPoints = isAnswered
    ? isTkp
      ? currentQ.s?.[currentSelected!] ?? 0
      : currentSelected === currentQ.k
      ? 5
      : 0
    : 0;

  return (
    <div className="space-y-4">
      {/* Top Practice Bar */}
      <div className="surface-card rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setPhase("SETUP")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter</span>
          </button>
          <span className="font-mono text-sm font-extrabold text-navy-900 dark:text-white">
            Soal {currentIndex + 1}/{questions.length}
          </span>
          <span
            className={`px-2 py-0.5 rounded-md text-xs font-extrabold ${
              currentQ.kat === "TWK"
                ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                : currentQ.kat === "TIU"
                ? "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                : "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
            }`}
          >
            {currentQ.kat}
          </span>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {currentQ.sub}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {timerEnabled && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
              <Timer className="w-3.5 h-3.5" />
              {formatClock(elapsedSec)}
            </span>
          )}
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
            Poin: {stats.totalPoints}
          </span>
          <button
            type="button"
            onClick={toggleBookmark}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
              currentQ.isBookmarked
                ? "bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-950/60 dark:border-amber-700 dark:text-amber-300"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {currentQ.isBookmarked ? (
              <BookmarkCheck className="w-4 h-4" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">
              {currentQ.isBookmarked ? "Tersimpan" : "Bookmark"}
            </span>
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="surface-card rounded-2xl p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>ID: {currentQ.externalId}</span>
              {currentQ.paket && <span>{currentQ.paket}</span>}
            </div>

            <p className="text-[15px] sm:text-base leading-[1.68] text-slate-900 dark:text-slate-100 whitespace-pre-line font-medium">
              {currentQ.q}
            </p>

            {currentQ.pre && (
              <pre className="figural-pre rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 p-4 text-slate-900 dark:text-slate-100">
                {currentQ.pre}
              </pre>
            )}

            {currentQ.imageUrl && (
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentQ.imageUrl}
                  alt={`Gambar soal ${currentQ.externalId}`}
                  className="max-h-72 mx-auto object-contain"
                />
              </div>
            )}

            {/* Options A-E */}
            <div className="space-y-2.5 pt-1">
              {OPTION_KEYS.map((opt) => {
                const isPicked = currentSelected === opt;
                const tkpScore = isTkp ? currentQ.s?.[opt] ?? 0 : null;
                const isBest = isTkp ? opt === bestTkpKey : opt === currentQ.k;

                let cardStyle =
                  "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 hover:border-navy-900 dark:hover:border-sky-500";
                if (isAnswered) {
                  if (isBest) {
                    cardStyle =
                      "border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/40 dark:border-emerald-600";
                  } else if (isPicked && !isBest) {
                    cardStyle = isTkp
                      ? "border-amber-400 bg-amber-50/80 dark:bg-amber-950/40 dark:border-amber-600"
                      : "border-red-500 bg-red-50/90 dark:bg-red-950/40 dark:border-red-600";
                  } else {
                    cardStyle =
                      "border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/20 opacity-85";
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelectOption(opt)}
                    className={`w-full min-h-[52px] text-left rounded-xl border-2 p-3.5 sm:p-4 flex items-start gap-3 transition-all cursor-pointer ${cardStyle}`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-extrabold ${
                        isAnswered && isBest
                          ? "bg-emerald-600 text-white"
                          : isAnswered && isPicked && !isBest
                          ? isTkp
                            ? "bg-amber-500 text-white"
                            : "bg-red-600 text-white"
                          : isPicked
                          ? "bg-navy-900 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {opt}
                    </span>

                    <span className="flex-1 text-sm sm:text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
                      {currentQ.o[opt]}
                    </span>

                    {isAnswered && isTkp && tkpScore !== null && (
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-md font-mono text-xs font-extrabold ${
                          tkpScore === 5
                            ? "bg-emerald-600 text-white"
                            : tkpScore >= 4
                            ? "bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200"
                            : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        +{tkpScore}
                      </span>
                    )}

                    {isAnswered && !isTkp && isBest && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    {isAnswered && !isTkp && isPicked && !isBest && (
                      <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Instant Feedback & Explanation Card */}
          {isAnswered && (
            <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4 animate-fade-up">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isTkp ? (
                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                        earnedPoints === 5
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : earnedPoints >= 4
                          ? "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      Skor TKP Anda: +{earnedPoints} poin · Opsi Terbaik: {bestTkpKey} (+5)
                    </span>
                  ) : earnedPoints === 5 ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      Jawaban Benar (+5 poin)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300">
                      <XCircle className="w-4 h-4" />
                      Kurang Tepat (0 poin) · Kunci: {currentQ.k}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowExplanation((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-900 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  {showExplanation ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Sembunyikan Pembahasan</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Tampilkan Pembahasan</span>
                    </>
                  )}
                </button>
              </div>

              {showExplanation && (
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {isTkp && currentQ.s && (
                    <div className="flex flex-wrap gap-2">
                      {OPTION_KEYS.map((k) => (
                        <span
                          key={k}
                          className={`font-mono text-xs font-bold px-2.5 py-1 rounded-md ${
                            currentQ.s![k] === 5
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {k}={currentQ.s![k]}
                        </span>
                      ))}
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Pembahasan Lengkap
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">
                      {currentQ.p}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Bar */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold cursor-pointer"
              >
                <span>Selanjutnya</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSummary(true)}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold cursor-pointer"
              >
                <span>Lihat Ringkasan Sesi</span>
              </button>
            )}
          </div>
        </div>

        {/* Question Navigator Sidebar / Strip */}
        <aside className="lg:col-span-4 surface-card rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-navy-900 dark:text-white">
              Navigasi Latihan
            </h2>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {stats.answered}/{questions.length} dijawab
            </span>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const sel = selectedMap[q.id];
              const isCurrent = idx === currentIndex;
              let btnClass =
                "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-transparent";
              if (sel) {
                const good =
                  q.kat === "TKP" ? (q.s?.[sel] ?? 0) >= 4 : sel === q.k;
                btnClass = good
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-red-500 text-white border-red-500";
              }
              if (isCurrent) {
                btnClass += " ring-2 ring-navy-900 dark:ring-sky-400 ring-offset-2 dark:ring-offset-slate-900";
              }
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-10 rounded-lg border font-mono text-xs font-bold transition-all cursor-pointer ${btnClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowSummary(true)}
            className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Akhiri &amp; Lihat Skor Sesi
          </button>
        </aside>
      </div>
    </div>
  );
}
