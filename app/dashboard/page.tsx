import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ClipboardCheck,
  BookOpenCheck,
  Swords,
  Trophy,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Clock,
  Target,
  TrendingUp,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";
import { SKD_RULES } from "@/lib/constants";

export const metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ forbidden?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;

  const [submittedAttempts, activeAttempt, bookmarkCount] = await Promise.all([
    prisma.attempt.findMany({
      where: { userId: user.id, status: "SUBMITTED" },
      orderBy: { submittedAt: "desc" },
      take: 25,
      include: {
        package: { select: { title: true, code: true } },
        duetRoom: { select: { title: true, code: true } },
        answers: {
          include: {
            question: { select: { kat: true, sub: true } },
          },
        },
      },
    }),
    prisma.attempt.findFirst({
      where: {
        userId: user.id,
        status: "IN_PROGRESS",
        expiresAt: { gt: new Date() },
      },
      orderBy: { startedAt: "desc" },
      include: {
        package: { select: { title: true } },
        duetRoom: { select: { title: true, code: true } },
      },
    }),
    prisma.questionBookmark.count({ where: { userId: user.id } }),
  ]);

  const completedCount = submittedAttempts.length;
  const highestScore = submittedAttempts.reduce((max, a) => Math.max(max, a.scoreTotal), 0);
  const avgTwk = completedCount
    ? Math.round(submittedAttempts.reduce((s, a) => s + a.scoreTwk, 0) / completedCount)
    : 0;
  const avgTiu = completedCount
    ? Math.round(submittedAttempts.reduce((s, a) => s + a.scoreTiu, 0) / completedCount)
    : 0;
  const avgTkp = completedCount
    ? Math.round(submittedAttempts.reduce((s, a) => s + a.scoreTkp, 0) / completedCount)
    : 0;

  const lastAttempt = submittedAttempts[0] ?? null;

  const subAgg = new Map<
    string,
    { kat: string; sub: string; points: number; maxPoints: number; count: number }
  >();
  for (const att of submittedAttempts.slice(0, 10)) {
    for (const ans of att.answers) {
      const key = `${ans.question.kat}::${ans.question.sub}`;
      const cur = subAgg.get(key) ?? {
        kat: ans.question.kat,
        sub: ans.question.sub,
        points: 0,
        maxPoints: 0,
        count: 0,
      };
      cur.points += ans.pointsEarned;
      cur.maxPoints += 5;
      cur.count += 1;
      subAgg.set(key, cur);
    }
  }

  const weakestSubMateri = Array.from(subAgg.values())
    .map((item) => ({
      ...item,
      accuracy: item.maxPoints > 0 ? Math.round((item.points / item.maxPoints) * 100) : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3);

  return (
    <AppShell user={user}>
      <div className="space-y-5">
        {params.forbidden === "1" && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Halaman khusus Admin.</span>
          </div>
        )}

        {/* Compact Greeting Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white truncate">
              Halo, {user.name.split(" ")[0]}
            </h1>
            {user.targetInstansi && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {user.targetInstansi}
              </p>
            )}
          </div>

          <Link
            href="/bookmark"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-600" />
            <span>{bookmarkCount}</span>
          </Link>
        </div>

        {/* Active IN_PROGRESS Exam Banner */}
        {activeAttempt && (
          <div className="rounded-2xl bg-navy-900 text-white p-4 flex items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Ujian Aktif
                </p>
                <p className="text-sm font-bold truncate">
                  {activeAttempt.package?.title ||
                    (activeAttempt.duetRoom
                      ? `Duet ${activeAttempt.duetRoom.code}`
                      : "Tryout Acak 110")}
                </p>
              </div>
            </div>
            <Link
              href={`/ujian/${activeAttempt.id}`}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-navy-950 font-extrabold text-xs whitespace-nowrap shrink-0"
            >
              <span>Lanjut</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* 3 Compact Quick Action Tiles */}
        <section aria-label="Menu Cepat" className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <Link
            href="/tryout"
            className="surface-card rounded-2xl p-3.5 sm:p-5 hover:border-navy-900 dark:hover:border-sky-500 transition-colors flex flex-col items-center sm:items-start text-center sm:text-left gap-2"
          >
            <span className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-navy-900 text-white flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4 sm:w-5 sm:h-5" />
            </span>
            <div>
              <p className="text-xs sm:text-sm font-extrabold text-navy-900 dark:text-white">
                Tryout
              </p>
              <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
                110 Soal
              </p>
            </div>
          </Link>

          <Link
            href="/latihan"
            className="surface-card rounded-2xl p-3.5 sm:p-5 hover:border-emerald-600 transition-colors flex flex-col items-center sm:items-start text-center sm:text-left gap-2"
          >
            <span className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
              <BookOpenCheck className="w-4 h-4 sm:w-5 sm:h-5" />
            </span>
            <div>
              <p className="text-xs sm:text-sm font-extrabold text-navy-900 dark:text-white">
                Latihan
              </p>
              <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
                Pembahasan
              </p>
            </div>
          </Link>

          <Link
            href="/duet"
            className="surface-card rounded-2xl p-3.5 sm:p-5 hover:border-crimson-600 transition-colors flex flex-col items-center sm:items-start text-center sm:text-left gap-2"
          >
            <span className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-crimson-600 text-white flex items-center justify-center">
              <Swords className="w-4 h-4 sm:w-5 sm:h-5" />
            </span>
            <div>
              <p className="text-xs sm:text-sm font-extrabold text-navy-900 dark:text-white">
                Duet
              </p>
              <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
                Adu Skor
              </p>
            </div>
          </Link>
        </section>

        {/* Compact 2x2 KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          <div className="surface-card rounded-2xl p-3.5 sm:p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Selesai</span>
              <TrendingUp className="w-3.5 h-3.5 text-navy-700 dark:text-sky-400" />
            </div>
            <p className="font-mono text-2xl font-extrabold text-navy-900 dark:text-white mt-1.5">
              {completedCount}
            </p>
          </div>

          <div className="surface-card rounded-2xl p-3.5 sm:p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Tertinggi</span>
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <p className="font-mono text-2xl font-extrabold text-navy-900 dark:text-white mt-1.5">
              {highestScore}
              <span className="text-xs font-semibold text-slate-400">/550</span>
            </p>
          </div>

          <div className="surface-card rounded-2xl p-3.5 sm:p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Rata-rata</span>
              <Target className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <p className="font-mono text-2xl font-extrabold text-navy-900 dark:text-white mt-1.5">
              {avgTwk + avgTiu + avgTkp}
            </p>
          </div>

          <div className="surface-card rounded-2xl p-3.5 sm:p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Status PG</span>
              {lastAttempt ? (
                lastAttempt.isPassedPg ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-crimson-600" />
                )
              ) : (
                <Clock className="w-3.5 h-3.5 text-slate-400" />
              )}
            </div>
            <p
              className={`text-sm sm:text-base font-extrabold mt-2 ${
                !lastAttempt
                  ? "text-slate-400"
                  : lastAttempt.isPassedPg
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-crimson-600 dark:text-red-400"
              }`}
            >
              {!lastAttempt ? "Belum Ada" : lastAttempt.isPassedPg ? "LULUS PG" : "BELUM LULUS"}
            </p>
          </div>
        </section>

        {/* Subtest Bars & Weakest Sub-Materi */}
        <div className="grid lg:grid-cols-12 gap-4 sm:gap-5">
          <section className="lg:col-span-7 surface-card rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-navy-900 dark:text-white">
                Rata-rata vs Passing Grade
              </h2>
              <span className="text-[11px] font-mono text-slate-400">PG 2026</span>
            </div>

            <div className="space-y-3">
              {[
                { label: "TWK", score: avgTwk, pg: SKD_RULES.STANDARD.PASSING_GRADE.TWK, max: 150, color: "bg-red-600" },
                { label: "TIU", score: avgTiu, pg: SKD_RULES.STANDARD.PASSING_GRADE.TIU, max: 175, color: "bg-blue-600" },
                { label: "TKP", score: avgTkp, pg: SKD_RULES.STANDARD.PASSING_GRADE.TKP, max: 225, color: "bg-teal-600" },
              ].map((row) => {
                const pct = Math.min(100, Math.round((row.score / row.max) * 100));
                const pgPct = Math.round((row.pg / row.max) * 100);
                return (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-navy-900 dark:text-white">{row.label}</span>
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                        {row.score} <span className="text-slate-400 font-normal">/ {row.max} (PG {row.pg})</span>
                      </span>
                    </div>
                    <div className="relative h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                      <div className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white" style={{ left: `${pgPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-5 surface-card rounded-2xl p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-navy-900 dark:text-white">
              Perlu Dilatih
            </h2>

            {weakestSubMateri.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Selesaikan 1 tryout untuk melihat analisis.
              </p>
            ) : (
              <div className="space-y-2">
                {weakestSubMateri.map((item) => (
                  <div
                    key={`${item.kat}-${item.sub}`}
                    className="rounded-xl border border-slate-200 dark:border-slate-700/80 px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy-900 dark:text-white truncate">
                        [{item.kat}] {item.sub}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">{item.accuracy}%</p>
                    </div>
                    <Link
                      href={`/latihan?kat=${item.kat}&sub=${encodeURIComponent(item.sub)}`}
                      className="px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-bold shrink-0"
                    >
                      Latih
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Recent Attempts */}
        {submittedAttempts.length > 0 && (
          <section className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-navy-900 dark:text-white">
                Riwayat Terbaru
              </h2>
              <Link href="/riwayat" className="text-xs font-bold text-navy-900 dark:text-sky-400">
                Semua →
              </Link>
            </div>

            <div className="space-y-2">
              {submittedAttempts.slice(0, 4).map((att) => (
                <Link
                  key={att.id}
                  href={`/hasil/${att.id}`}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-3 flex items-center justify-between gap-3 hover:border-navy-900 transition-colors"
                >
                  <div className="min-w-0">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                        att.isPassedPg
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
                      }`}
                    >
                      {att.isPassedPg ? "LULUS" : "BELUM PG"}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-navy-900 dark:text-white truncate mt-1">
                      {att.package?.title || att.duetRoom?.title || "Tryout Acak 110"}
                    </p>
                  </div>
                  <span className="font-mono text-base font-extrabold text-navy-900 dark:text-white shrink-0">
                    {att.scoreTotal}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
