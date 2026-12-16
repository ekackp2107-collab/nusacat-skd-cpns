"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  Flag,
  Grid3X3,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  Maximize2,
  Minimize2,
  AlertTriangle,
  Loader2,
  Send,
  X,
  Swords,
  ChevronDown,
  ChevronUp,
  Type,
  RotateCcw,
  LogOut,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { useToast } from "./ToastProvider";
import { VIOLATION_META, type OptionKey } from "@/lib/constants";

interface ExamOption {
  displayLabel: OptionKey;
  valueKey: OptionKey;
  text: string;
}

interface ExamQuestion {
  index: number;
  id: string;
  kat: "TWK" | "TIU" | "TKP";
  sub: string;
  q: string;
  pre: string | null;
  imageUrl: string | null;
  options: ExamOption[];
}

interface DuetParticipantProgress {
  userId: string;
  name: string;
  answeredCount: number;
  violationCount: number;
  isFinished: boolean;
}

interface ExamPayload {
  status: "IN_PROGRESS" | "SUBMITTED";
  serverNow: string;
  attempt: {
    id: string;
    mode: string;
    packageTitle: string | null;
    totalQuestions: number;
    durationSeconds: number;
    startedAt: string;
    expiresAt: string;
    antiCheatEnabled: boolean;
    violationCount: number;
    maxViolations: number;
    integrityStatus: string;
    participantName: string;
    participantEmail: string;
  };
  duetRoom: {
    code: string;
    title: string;
    randomMode: string;
    participants: DuetParticipantProgress[];
  } | null;
  questions: ExamQuestion[];
  answers: Record<string, { selectedOption: string | null; isFlagged: boolean; timeSpentSec: number }>;
}

type NavFilter = "ALL" | "TWK" | "TIU" | "TKP" | "UNANSWERED" | "FLAGGED";

function formatCountdown(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ExamRoomClient({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [data, setData] = useState<ExamPayload | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<
    Record<string, { selectedOption: string | null; isFlagged: boolean }>
  >({});
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("saved");
  const [remainingSec, setRemainingSec] = useState<number>(6000);
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(0);

  // UI controls
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [navFilter, setNavFilter] = useState<NavFilter>("ALL");
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [fontScale, setFontScale] = useState<"normal" | "large">("normal");
  const [duetExpanded, setDuetExpanded] = useState(true);
  const [duetParticipants, setDuetParticipants] = useState<DuetParticipantProgress[]>([]);

  // Anti-cheat states
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [violationCount, setViolationCount] = useState(0);
  const [maxViolations, setMaxViolations] = useState(5);
  const [antiCheatModal, setAntiCheatModal] = useState<{
    title: string;
    detail: string;
    count: number;
    max: number;
  } | null>(null);

  const submittingRef = useRef(false);
  const lastStrikeAtRef = useRef<number>(0);
  const lastQuestionEnterRef = useRef<number>(Date.now());
  const currentIdxRef = useRef(0);
  currentIdxRef.current = currentIdx;

  const redirectAfterSubmit = useCallback(
    (duetRoomCode?: string | null) => {
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } catch {
        // ignore
      }
      if (duetRoomCode) {
        router.replace(`/duet/${duetRoomCode}/hasil`);
      } else {
        router.replace(`/hasil/${attemptId}`);
      }
    },
    [attemptId, router]
  );

  // 1. Initial load (zero-leakage payload)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/attempts/${attemptId}`, { cache: "no-store" });
        const json = await res.json();
        if (cancelled) return;

        if (!res.ok) {
          setLoadError(json.error || "Gagal memuat ruang ujian.");
          setLoading(false);
          return;
        }

        if (json.status === "SUBMITTED") {
          redirectAfterSubmit(json.duetRoomCode);
          return;
        }

        const payload = json as ExamPayload;
        const offset = new Date(payload.serverNow).getTime() - Date.now();
        setClockOffsetMs(offset);
        const rem = Math.max(
          0,
          Math.floor((new Date(payload.attempt.expiresAt).getTime() - (Date.now() + offset)) / 1000)
        );
        setRemainingSec(rem);
        setData(payload);
        setViolationCount(payload.attempt.violationCount);
        setMaxViolations(payload.attempt.maxViolations);
        if (payload.duetRoom) {
          setDuetParticipants(payload.duetRoom.participants);
        }

        const initAns: Record<string, { selectedOption: string | null; isFlagged: boolean }> = {};
        for (const [k, v] of Object.entries(payload.answers)) {
          initAns[k] = { selectedOption: v.selectedOption, isFlagged: v.isFlagged };
        }
        setAnswers(initAns);
        lastQuestionEnterRef.current = Date.now();
        setLoading(false);
      } catch {
        if (!cancelled) {
          setLoadError("Koneksi ke server ujian terputus.");
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [attemptId, redirectAfterSubmit]);

  // 2. Authoritative submit handler
  const handleSubmitExam = useCallback(
    async (reason: "MANUAL" | "TIMEOUT" | "VIOLATION_LIMIT" = "MANUAL") => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      try {
        const res = await fetch(`/api/attempts/${attemptId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason }),
        });
        const json = await res.json();
        if (res.ok) {
          toast({
            title:
              reason === "TIMEOUT"
                ? "Waktu Habis — Ujian Diselesaikan Otomatis"
                : reason === "VIOLATION_LIMIT"
                ? "Batas Pelanggaran Tercapai — Ujian Dihentikan"
                : "Ujian Berhasil Diselesaikan",
            variant: reason === "MANUAL" ? "success" : "warning",
          });
          redirectAfterSubmit(json.duetRoomCode ?? data?.duetRoom?.code);
        } else {
          submittingRef.current = false;
          setSubmitting(false);
          toast({ title: "Gagal mengirim ujian", description: json.error, variant: "error" });
        }
      } catch {
        submittingRef.current = false;
        setSubmitting(false);
        toast({ title: "Koneksi gagal saat submit", variant: "error" });
      }
    },
    [attemptId, data?.duetRoom?.code, redirectAfterSubmit, toast]
  );

  // 3. Server-synced countdown timer
  useEffect(() => {
    if (!data || data.status !== "IN_PROGRESS") return;
    const expiresMs = new Date(data.attempt.expiresAt).getTime();

    const tick = () => {
      const serverNowApprox = Date.now() + clockOffsetMs;
      const left = Math.max(0, Math.floor((expiresMs - serverNowApprox) / 1000));
      setRemainingSec(left);
      if (left <= 0 && !submittingRef.current) {
        handleSubmitExam("TIMEOUT");
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [clockOffsetMs, data, handleSubmitExam]);

  // 4. Duet Room live progress polling (every 3 seconds, zero score leakage)
  useEffect(() => {
    const code = data?.duetRoom?.code;
    if (!code) return;

    const poll = async () => {
      try {
        const res = await fetch(`/api/duet/rooms/${code}`, { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (Array.isArray(json.participants)) {
          setDuetParticipants(
            json.participants.map(
              (p: {
                userId: string;
                name: string;
                answeredCount: number;
                violationCount: number;
                attemptStatus: string;
              }) => ({
                userId: p.userId,
                name: p.name,
                answeredCount: p.answeredCount,
                violationCount: p.violationCount,
                isFinished: p.attemptStatus === "SUBMITTED",
              })
            )
          );
        }
      } catch {
        // silent retry
      }
    };

    const timer = setInterval(poll, 3000);
    return () => clearInterval(timer);
  }, [data?.duetRoom?.code]);

  // 5. Anti-Cheating Violation Reporter
  const reportViolation = useCallback(
    async (
      type:
        | "TAB_SWITCH"
        | "WINDOW_BLUR"
        | "EXIT_FULLSCREEN"
        | "COPY_ATTEMPT"
        | "CONTEXT_MENU"
        | "DEVTOOLS_SHORTCUT"
        | "SCREENSHOT_KEY"
        | "MULTI_TAB",
      detail?: string
    ) => {
      if (!data || submittingRef.current) return;
      const meta = VIOLATION_META[type];
      const now = Date.now();
      // Debounce rapid paired events (e.g. blur + visibilitychange firing together)
      if (meta?.isStrike && now - lastStrikeAtRef.current < 2500) {
        return;
      }
      if (meta?.isStrike) {
        lastStrikeAtRef.current = now;
      }

      try {
        const res = await fetch(`/api/attempts/${attemptId}/violation`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type,
            detail: detail || meta?.description,
            questionIndex: currentIdxRef.current + 1,
          }),
        });
        const json = await res.json();
        if (!res.ok) return;

        if (typeof json.violationCount === "number") {
          setViolationCount(json.violationCount);
        }

        if (json.autoSubmitted) {
          submittingRef.current = true;
          toast({
            title: "Ujian Dihentikan Otomatis (Batas Pelanggaran)",
            description: "Batas pelanggaran anti-kecurangan tercapai. Jawaban Anda telah dikunci.",
            variant: "error",
          });
          redirectAfterSubmit(data.duetRoom?.code);
          return;
        }

        if (meta?.isStrike) {
          setAntiCheatModal({
            title: meta.label,
            detail:
              detail ||
              `${meta.description} Peringatan ini tercatat di server dan akan tampil pada rapor integritas Anda.`,
            count: json.violationCount ?? violationCount + 1,
            max: json.maxViolations ?? maxViolations,
          });
        } else {
          toast({
            title: meta?.label || "Tindakan Diblokir",
            description: "Aksi salin/klik kanan dinonaktifkan selama ujian CAT.",
            variant: "warning",
          });
        }
      } catch {
        // ignore network hiccup
      }
    },
    [attemptId, data, maxViolations, redirectAfterSubmit, toast, violationCount]
  );

  // 6. Anti-Cheating Event Listeners (Visibility, Blur, Fullscreen, Copy/Paste, Shortcuts, Multi-Tab)
  useEffect(() => {
    if (!data) return;

    setIsFullscreen(Boolean(document.fullscreenElement));

    const handleVisibility = () => {
      if (document.hidden) {
        reportViolation(
          "TAB_SWITCH",
          "Anda berpindah tab atau meminimalkan browser saat ujian berlangsung."
        );
      }
    };

    const handleBlur = () => {
      if (!document.hidden) {
        reportViolation(
          "WINDOW_BLUR",
          "Fokus layar berpindah keluar dari jendela ujian CAT."
        );
      }
    };

    const handleFullscreenChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (!fs && data.attempt.antiCheatEnabled && !submittingRef.current) {
        reportViolation(
          "EXIT_FULLSCREEN",
          "Anda keluar dari mode Layar Penuh (Fullscreen) sebelum ujian selesai."
        );
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      reportViolation("CONTEXT_MENU");
    };

    const handleCopyCutPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      reportViolation("COPY_ATTEMPT", `Upaya ${e.type} teks soal diblokir.`);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // Block DevTools / View Source / Print / Copy / Paste
      if (
        e.key === "F12" ||
        (ctrlOrMeta && e.shiftKey && ["i", "j", "c"].includes(key)) ||
        (ctrlOrMeta && ["u", "p"].includes(key))
      ) {
        e.preventDefault();
        reportViolation("DEVTOOLS_SHORTCUT", `Shortcut ${e.key} diblokir selama ujian.`);
        return;
      }

      if (ctrlOrMeta && ["c", "v", "x", "a"].includes(key)) {
        e.preventDefault();
        reportViolation("COPY_ATTEMPT", `Shortcut Ctrl+${key.toUpperCase()} diblokir.`);
        return;
      }

      if (e.key === "PrintScreen") {
        e.preventDefault();
        reportViolation("SCREENSHOT_KEY", "Tombol PrintScreen terdeteksi.");
        return;
      }

      // Helpful CAT keyboard navigation (when modal not open)
      if (!submitModalOpen && !antiCheatModal) {
        if (e.key === "ArrowRight") {
          setCurrentIdx((i) => Math.min(data.questions.length - 1, i + 1));
        } else if (e.key === "ArrowLeft") {
          setCurrentIdx((i) => Math.max(0, i - 1));
        }
      }
    };

    // Multi-tab detection using BroadcastChannel
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      const tabId = `${Date.now()}-${Math.random()}`;
      channel = new BroadcastChannel(`nusacat_exam_${attemptId}`);
      channel.postMessage({ type: "PING", tabId });
      channel.onmessage = (ev) => {
        if (ev.data?.tabId !== tabId) {
          if (ev.data?.type === "PING") {
            channel?.postMessage({ type: "CONFLICT", tabId });
          }
          reportViolation(
            "MULTI_TAB",
            "Sesi ujian yang sama terdeteksi terbuka di lebih dari satu tab browser."
          );
        }
      };
    }

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("copy", handleCopyCutPaste);
    document.addEventListener("cut", handleCopyCutPaste);
    document.addEventListener("paste", handleCopyCutPaste);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("copy", handleCopyCutPaste);
      document.removeEventListener("cut", handleCopyCutPaste);
      document.removeEventListener("paste", handleCopyCutPaste);
      window.removeEventListener("keydown", handleKeyDown);
      channel?.close();
    };
  }, [antiCheatModal, attemptId, data, reportViolation, submitModalOpen]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      toast({
        title: "Fullscreen tidak didukung browser ini",
        description: "Tetap berada di tab ini selama ujian berlangsung.",
        variant: "info",
      });
    }
  };

  // 7. Autosave answer & flag to server
  const persistAnswer = useCallback(
    async (
      questionId: string,
      patch: { selectedOption?: string | null; isFlagged?: boolean }
    ) => {
      const now = Date.now();
      const deltaSec = Math.min(300, Math.max(0, Math.round((now - lastQuestionEnterRef.current) / 1000)));
      lastQuestionEnterRef.current = now;

      setSaveStatus("saving");
      try {
        const res = await fetch(`/api/attempts/${attemptId}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId,
            ...patch,
            timeSpentDeltaSec: deltaSec,
          }),
        });
        const json = await res.json();
        if (res.status === 409 && json.status === "SUBMITTED") {
          redirectAfterSubmit(data?.duetRoom?.code);
          return;
        }
        if (!res.ok) {
          setSaveStatus("error");
          return;
        }
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    },
    [attemptId, data?.duetRoom?.code, redirectAfterSubmit]
  );

  const currentQuestion = data?.questions[currentIdx] ?? null;
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

  const handleChooseOption = (valueKey: OptionKey) => {
    if (!currentQuestion) return;
    const prev = answers[currentQuestion.id] ?? { selectedOption: null, isFlagged: false };
    setAnswers((all) => ({
      ...all,
      [currentQuestion.id]: { ...prev, selectedOption: valueKey },
    }));
    persistAnswer(currentQuestion.id, { selectedOption: valueKey });
  };

  const handleToggleFlag = () => {
    if (!currentQuestion) return;
    const prev = answers[currentQuestion.id] ?? { selectedOption: null, isFlagged: false };
    const nextFlag = !prev.isFlagged;
    setAnswers((all) => ({
      ...all,
      [currentQuestion.id]: { ...prev, isFlagged: nextFlag },
    }));
    persistAnswer(currentQuestion.id, { isFlagged: nextFlag });
  };

  const goToQuestion = (nextIndex: number) => {
    lastQuestionEnterRef.current = Date.now();
    setCurrentIdx(nextIndex);
    setDrawerOpen(false);
  };

  const handleResetExam = async () => {
    if (resetting) return;
    setResetting(true);
    submittingRef.current = true;
    try {
      const res = await fetch(`/api/attempts/${attemptId}/reset`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        submittingRef.current = false;
        setResetting(false);
        toast({ title: "Gagal reset", description: json.error, variant: "error" });
        return;
      }
      toast({ title: "Ujian di-reset · 110 soal acak baru!", variant: "success" });
      window.location.assign(`/ujian/${json.attempt.id}`);
    } catch {
      submittingRef.current = false;
      setResetting(false);
      toast({ title: "Koneksi gagal", variant: "error" });
    }
  };

  const handleSaveAndExit = async () => {
    submittingRef.current = true;
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {}
    }
    const answeredCount = data
      ? data.questions.filter((q) => Boolean(answers[q.id]?.selectedOption)).length
      : 0;
    const totalCount = data?.questions.length ?? 110;
    toast({
      title: `Progres tersimpan (${answeredCount}/${totalCount})`,
      variant: "success",
    });
    router.push(data?.duetRoom ? `/duet/${data.duetRoom.code}` : "/tryout");
  };

  // Summary counts for navigator & confirmation modal
  const counts = useMemo(() => {
    if (!data) return { answered: 0, flagged: 0, unanswered: 0 };
    let answered = 0;
    let flagged = 0;
    for (const q of data.questions) {
      const a = answers[q.id];
      if (a?.selectedOption) answered++;
      if (a?.isFlagged) flagged++;
    }
    return {
      answered,
      flagged,
      unanswered: data.questions.length - answered,
    };
  }, [answers, data]);

  const filteredNavQuestions = useMemo(() => {
    if (!data) return [];
    return data.questions.filter((q) => {
      const a = answers[q.id];
      if (navFilter === "TWK" || navFilter === "TIU" || navFilter === "TKP") {
        return q.kat === navFilter;
      }
      if (navFilter === "UNANSWERED") return !a?.selectedOption;
      if (navFilter === "FLAGGED") return Boolean(a?.isFlagged);
      return true;
    });
  }, [answers, data, navFilter]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-canvas)] p-6 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-navy-900 dark:text-sky-400" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          Menyiapkan Ruang Ujian CAT BKN &amp; Sinkronisasi Timer Server...
        </p>
      </div>
    );
  }

  if (loadError || !data || !currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] p-4">
        <div className="max-w-md w-full surface-elevated rounded-2xl p-6 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-crimson-600 mx-auto" />
          <h1 className="text-lg font-extrabold text-navy-900 dark:text-white">
            Gagal Memuat Ujian
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{loadError}</p>
          <button
            type="button"
            onClick={() => router.push("/tryout")}
            className="px-5 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-bold cursor-pointer"
          >
            Kembali ke Daftar Tryout
          </button>
        </div>
      </div>
    );
  }

  const isUrgent = remainingSec < 600; // < 10 menit
  const isWarn = remainingSec < 900 && !isUrgent; // < 15 menit
  const watermarkText = `${data.attempt.participantName} · ${data.attempt.participantEmail} · #${attemptId.slice(-6).toUpperCase()}`;

  const NavigatorPanel = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-extrabold text-navy-900 dark:text-white">
            Navigator {data.questions.length} Soal
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Hijau: Dijawab ({counts.answered}) · Kuning: Ragu ({counts.flagged}) · Kosong ({counts.unanswered})
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Tutup navigator"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5 py-3">
        {(
          [
            { id: "ALL", label: "Semua" },
            { id: "TWK", label: "TWK" },
            { id: "TIU", label: "TIU" },
            { id: "TKP", label: "TKP" },
            { id: "UNANSWERED", label: `Kosong (${counts.unanswered})` },
            { id: "FLAGGED", label: `Ragu (${counts.flagged})` },
          ] as Array<{ id: NavFilter; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setNavFilter(tab.id)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
              navFilter === tab.id
                ? "bg-navy-900 text-white dark:bg-sky-500 dark:text-slate-950"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 5-Column Grid */}
      <div className="flex-1 overflow-y-auto pr-1 py-1">
        {filteredNavQuestions.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-8">
            Tidak ada soal pada filter ini.
          </p>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {filteredNavQuestions.map((q) => {
              const idx = q.index - 1;
              const a = answers[q.id];
              const isCurrent = idx === currentIdx;
              const isFlagged = Boolean(a?.isFlagged);
              const isAnswered = Boolean(a?.selectedOption);

              let colorClass =
                "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700";
              if (isCurrent) {
                colorClass = "bg-blue-600 text-white border-blue-700 ring-2 ring-blue-300 dark:ring-blue-500";
              } else if (isFlagged) {
                colorClass = "bg-amber-400 text-slate-950 border-amber-500";
              } else if (isAnswered) {
                colorClass = "bg-emerald-600 text-white border-emerald-700";
              }

              const displayOpt = a?.selectedOption
                ? q.options.find((o) => o.valueKey === a.selectedOption)?.displayLabel ??
                  a.selectedOption
                : null;

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToQuestion(idx)}
                  className={`h-10 rounded-lg border font-mono text-xs font-bold flex flex-col items-center justify-center leading-none transition-all cursor-pointer ${colorClass}`}
                >
                  <span>{q.index}</span>
                  {displayOpt && (
                    <span className="text-[9px] opacity-85 mt-0.5">{displayOpt}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend & Action Buttons */}
      <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" /> Dijawab
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" /> Ragu
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" /> Aktif
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-slate-300 dark:bg-slate-700" /> Kosong
          </span>
        </div>

        <div className={data.duetRoom ? "" : "grid grid-cols-2 gap-2"}>
          {!data.duetRoom && (
            <button
              id="open-reset-modal-btn"
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setResetModalOpen(true);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-navy-900 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          )}

          <button
            id="open-submit-modal-btn"
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              setSubmitModalOpen(true);
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs sm:text-sm font-extrabold whitespace-nowrap shadow-sm transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Selesai</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] exam-protected relative">
      {/* Subtle Anti-Screenshot Diagonal Watermark */}
      <div className="exam-watermark" aria-hidden="true">
        <div className="w-[180%] h-[180%] -translate-x-1/4 -translate-y-1/4 -rotate-24 grid grid-cols-3 gap-y-24 gap-x-12 content-center">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="font-mono text-xs font-bold tracking-widest text-slate-900 dark:text-white whitespace-nowrap"
            >
              {watermarkText}
            </span>
          ))}
        </div>
      </div>

      {/* Sticky Compact Exam Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#101a28]/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2">
          {/* Left: Question No + Category Badge */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="font-mono text-xs sm:text-base font-extrabold text-navy-900 dark:text-white shrink-0">
              {currentQuestion.index}
              <span className="text-slate-400 font-semibold">/{data.questions.length}</span>
            </span>
            <span
              className={`px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-extrabold shrink-0 ${
                currentQuestion.kat === "TWK"
                  ? "bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300"
                  : currentQuestion.kat === "TIU"
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
                  : "bg-teal-100 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300"
              }`}
            >
              {currentQuestion.kat}
            </span>
            <span className="hidden md:inline text-xs font-semibold text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
              {currentQuestion.sub}
            </span>
          </div>

          {/* Center: Big Server-Synced Countdown Timer */}
          <div
            id="cat-countdown-timer"
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-4 py-1 sm:py-1.5 rounded-lg sm:rounded-xl font-mono text-xs sm:text-lg font-extrabold tabular-nums border shrink-0 transition-colors ${
              isUrgent
                ? "bg-red-600 text-white border-red-700 animate-pulse"
                : isWarn
                ? "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700"
                : "bg-navy-900 text-white border-navy-900 dark:bg-slate-800 dark:border-slate-700"
            }`}
          >
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>{formatCountdown(remainingSec)}</span>
          </div>

          {/* Right: Integrity Shield + Controls + Mobile Navigator Button */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <span
              title={`Pelanggaran Anti-Kecurangan: ${violationCount}/${maxViolations}`}
              className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-[11px] font-bold border ${
                violationCount === 0
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                  : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800"
              }`}
            >
              {violationCount === 0 ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {violationCount === 0 ? "Aman" : `${violationCount}/${maxViolations}`}
              </span>
              <span className="sm:hidden font-mono">{violationCount}</span>
            </span>

            <button
              type="button"
              onClick={() => setFontScale((f) => (f === "normal" ? "large" : "normal"))}
              title="Ubah ukuran huruf soal"
              aria-label="Ubah ukuran huruf soal"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Type className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? "Keluar layar penuh" : "Mode layar penuh"}
              aria-label="Toggle fullscreen"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <ThemeToggle className="hidden md:inline-flex" />

            <button
              type="button"
              onClick={handleSaveAndExit}
              title="Simpan progres & keluar sementara"
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>

            <button
              id="mobile-navigator-btn"
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg bg-navy-900 text-white text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <Grid3X3 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Soal</span>
            </button>
          </div>
        </div>
      </header>

      {/* Collapsible Duet Room Live Progress Bar (no scores leaked!) */}
      {data.duetRoom && (
        <div className="relative z-10 border-b border-slate-200 dark:border-slate-800 bg-navy-50/90 dark:bg-slate-900/80">
          <div className="mx-auto max-w-7xl px-3 sm:px-6 py-2">
            <button
              type="button"
              onClick={() => setDuetExpanded((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-bold text-navy-900 dark:text-sky-300 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-crimson-600" />
                Live Progress Duet Room ({data.duetRoom.code}) — {data.duetRoom.title}
              </span>
              {duetExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {duetExpanded && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-2.5 pb-1">
                {duetParticipants.map((p) => {
                  const pct = Math.min(
                    100,
                    Math.round((p.answeredCount / data.questions.length) * 100)
                  );
                  return (
                    <div
                      key={p.userId}
                      className="rounded-lg bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 px-3 py-2"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold gap-2">
                        <span className="truncate text-slate-800 dark:text-slate-100">
                          {p.name}
                        </span>
                        <span className="font-mono text-navy-900 dark:text-sky-300 shrink-0">
                          {p.isFinished
                            ? "Selesai"
                            : `${p.answeredCount}/${data.questions.length}`}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mt-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            p.isFinished ? "bg-emerald-500" : "bg-navy-900 dark:bg-sky-400"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Reminder Banner when strict mode is active */}
      {data.attempt.antiCheatEnabled && !isFullscreen && (
        <div className="relative z-10 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-3 py-1.5">
          <div className="mx-auto max-w-7xl flex items-center justify-between gap-2 text-[11px] text-amber-900 dark:text-amber-200">
            <span className="font-bold truncate">Anti-curang aktif · Gunakan Fullscreen</span>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="px-2.5 py-1 rounded-md bg-amber-600 text-white font-bold text-[11px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fullscreen
            </button>
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <main className="relative z-10 flex-1 mx-auto w-full max-w-7xl px-3 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-8">
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Question Card Column */}
          <div className="lg:col-span-8 space-y-4">
            <article className="surface-card rounded-2xl p-4 sm:p-7 space-y-5">
              {/* Sub-header metadata */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    Sub-materi:
                  </span>
                  <span className="text-xs font-extrabold text-navy-900 dark:text-sky-300">
                    {currentQuestion.sub}
                  </span>
                </div>

                {/* Autosave status pill */}
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {saveStatus === "saving" ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                      <span>Menyimpan...</span>
                    </>
                  ) : saveStatus === "error" ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-crimson-600" />
                      <span className="text-crimson-600">Gagal sinkron — coba pilih ulang</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Tersimpan otomatis</span>
                    </>
                  )}
                </span>
              </div>

              {/* Question Text */}
              <p
                className={`leading-[1.7] text-slate-900 dark:text-slate-100 whitespace-pre-line font-medium ${
                  fontScale === "large" ? "text-base sm:text-lg" : "text-[15px] sm:text-base"
                }`}
              >
                {currentQuestion.q}
              </p>

              {/* Monospace Figural Pre Block */}
              {currentQuestion.pre && (
                <pre className="figural-pre rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 p-4 text-slate-900 dark:text-slate-100">
                  {currentQuestion.pre}
                </pre>
              )}

              {/* Optional Figural Image */}
              {currentQuestion.imageUrl && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentQuestion.imageUrl}
                    alt={`Ilustrasi soal nomor ${currentQuestion.index}`}
                    draggable={false}
                    className="max-h-72 mx-auto object-contain"
                  />
                </div>
              )}

              {/* Options A-E */}
              <div className="space-y-2.5 pt-1">
                {currentQuestion.options.map((opt) => {
                  const selected = currentAnswer?.selectedOption === opt.valueKey;
                  return (
                    <button
                      key={opt.displayLabel}
                      type="button"
                      onClick={() => handleChooseOption(opt.valueKey)}
                      className={`w-full min-h-[52px] text-left rounded-xl border-2 p-3.5 sm:p-4 flex items-start gap-3 transition-all cursor-pointer ${
                        selected
                          ? "border-navy-900 bg-navy-50 dark:border-sky-400 dark:bg-sky-950/50 shadow-xs"
                          : "border-slate-200 dark:border-slate-700/90 bg-white dark:bg-slate-900/40 hover:border-navy-700 dark:hover:border-sky-600"
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-extrabold transition-colors ${
                          selected
                            ? "bg-navy-900 text-white dark:bg-sky-400 dark:text-slate-950"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {opt.displayLabel}
                      </span>
                      <span
                        className={`flex-1 leading-relaxed ${
                          fontScale === "large" ? "text-base" : "text-sm sm:text-[15px]"
                        } ${
                          selected
                            ? "font-semibold text-navy-950 dark:text-white"
                            : "text-slate-800 dark:text-slate-200"
                        }`}
                      >
                        {opt.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            </article>

            {/* Desktop Action Bar */}
            <div className="hidden lg:flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => goToQuestion(Math.max(0, currentIdx - 1))}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Sebelumnya</span>
              </button>

              <button
                type="button"
                onClick={handleToggleFlag}
                className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl border text-sm font-bold transition-colors cursor-pointer ${
                  currentAnswer?.isFlagged
                    ? "bg-amber-400 border-amber-500 text-slate-950"
                    : "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100"
                }`}
              >
                <Flag className="w-4 h-4" />
                <span>{currentAnswer?.isFlagged ? "Ditandai Ragu-Ragu" : "Tandai Ragu-Ragu"}</span>
              </button>

              {currentIdx < data.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goToQuestion(Math.min(data.questions.length - 1, currentIdx + 1))}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold cursor-pointer"
                >
                  <span>Simpan &amp; Lanjut</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSubmitModalOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-sm font-bold cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Selesai Ujian</span>
                </button>
              )}
            </div>
          </div>

          {/* Desktop Right Sticky Navigator Panel */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-22">
            <div className="surface-card rounded-2xl p-5 max-h-[calc(100vh-7rem)] flex flex-col">
              {NavigatorPanel}
            </div>
          </aside>
        </div>
      </main>

      {/* Sticky Thumb-Friendly Mobile Bottom Action Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#101a28]/95 backdrop-blur-md px-3 pt-2.5 pb-safe">
        <div className="grid grid-cols-12 gap-2">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => goToQuestion(Math.max(0, currentIdx - 1))}
            className="col-span-4 inline-flex items-center justify-center gap-1 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Sebelum</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFlag}
            className={`col-span-3 inline-flex items-center justify-center gap-1 py-3 rounded-xl border text-xs font-bold ${
              currentAnswer?.isFlagged
                ? "bg-amber-400 border-amber-500 text-slate-950"
                : "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
            }`}
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Ragu</span>
          </button>

          {currentIdx < data.questions.length - 1 ? (
            <button
              type="button"
              onClick={() => goToQuestion(Math.min(data.questions.length - 1, currentIdx + 1))}
              className="col-span-5 inline-flex items-center justify-center gap-1 py-3 rounded-xl bg-navy-900 text-white text-xs font-extrabold"
            >
              <span>Selanjutnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              className="col-span-5 inline-flex items-center justify-center gap-1 py-3 rounded-xl bg-crimson-600 text-white text-xs font-extrabold"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Selesai</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Slide-Over / Bottom-Sheet Navigator Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 bg-white dark:bg-[#121d2d] rounded-t-3xl border-t border-slate-200 dark:border-slate-700 p-5 h-[82vh] flex flex-col animate-fade-up">
            <div className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-3 shrink-0" />
            {NavigatorPanel}
          </div>
        </div>
      )}

      {/* Anti-Cheating Strike Warning Modal */}
      {antiCheatModal && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs"
        >
          <div className="w-full max-w-md surface-elevated rounded-2xl overflow-hidden animate-fade-up">
            <div className="bg-crimson-600 text-white px-5 py-4 flex items-center gap-3">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-red-100">
                  Peringatan Anti-Kecurangan ({antiCheatModal.count}/{antiCheatModal.max})
                </p>
                <h3 className="text-base font-extrabold">{antiCheatModal.title}</h3>
              </div>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {antiCheatModal.detail}
              </p>
              <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-3 text-xs text-red-800 dark:text-red-300 font-semibold">
                Sisa toleransi sebelum Auto-Submit otomatis:{" "}
                <strong className="font-mono">
                  {Math.max(0, antiCheatModal.max - antiCheatModal.count)} pelanggaran
                </strong>
                .
              </div>
              <button
                type="button"
                onClick={async () => {
                  setAntiCheatModal(null);
                  if (data.attempt.antiCheatEnabled && !document.fullscreenElement) {
                    try {
                      await document.documentElement.requestFullscreen();
                    } catch {
                      // ignore
                    }
                  }
                }}
                className="w-full py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-extrabold cursor-pointer"
              >
                Saya Mengerti &amp; Kembali ke Ujian
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Submit Modal */}
      {submitModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
        >
          <div className="w-full max-w-md surface-elevated rounded-2xl p-6 space-y-5 animate-fade-up">
            <div>
              <h3 className="text-lg font-extrabold text-navy-900 dark:text-white">
                Konfirmasi Selesai Ujian
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Setelah dikirim, jawaban dikunci dan skor resmi CAT BKN langsung dihitung server.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3">
                <p className="font-mono text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                  {counts.answered}
                </p>
                <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                  Dijawab
                </p>
              </div>
              <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3">
                <p className="font-mono text-xl font-extrabold text-slate-700 dark:text-slate-200">
                  {counts.unanswered}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Kosong
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3">
                <p className="font-mono text-xl font-extrabold text-amber-700 dark:text-amber-400">
                  {counts.flagged}
                </p>
                <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  Ragu-Ragu
                </p>
              </div>
            </div>

            {counts.unanswered > 0 && (
              <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
                Masih ada <strong>{counts.unanswered} soal belum dijawab</strong>. Tidak ada sistem
                pengurangan nilai (minus) di SKD CPNS — sebaiknya isi seluruh soal TKP!
              </p>
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setSubmitModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Batal
              </button>
              <button
                id="confirm-submit-exam-btn"
                type="button"
                disabled={submitting}
                onClick={() => handleSubmitExam("MANUAL")}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-crimson-600 hover:bg-crimson-700 disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span>Kirim</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Modal */}
      {resetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm surface-elevated rounded-2xl p-5 space-y-4 animate-fade-up">
            <div>
              <h3 className="text-base font-extrabold text-navy-900 dark:text-white">
                Reset Ujian?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Waktu 100m diulang &amp; 110 soal diacak baru dari 1.100 soal.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetModalOpen(false)}
                className="py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                id="confirm-reset-exam-btn"
                type="button"
                disabled={resetting}
                onClick={handleResetExam}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer"
              >
                {resetting ? (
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
