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
  title: "Dashboard Peserta",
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

  const [submittedAttempts, activeAttempt, bookmarkCount, totalQuestions] = await Promise.all([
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
    prisma.question.count({ where: { isActive: true } }),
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

  // Compute Top 3 Weakest Sub-Materi across user's submitted answers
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
      <div className="space-y-6">
        {params.forbidden === "1" && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-900 dark:text-amber-200 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Halaman Admin Panel hanya dapat diakses oleh akun dengan role ADMIN.</span>
          </div>
        )}

        {/* Greeting Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Dashboard Peserta SKD CPNS 2026
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-1">
              Halo, {user.name.split(" ")[0]}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {user.targetInstansi
                ? `Target Instansi: ${user.targetInstansi} · `
                : ""}
              Bank soal aktif: {totalQuestions.toLocaleString("id-ID")} soal tervalidasi.
            </p>
          </div>

          <Link
            href="/bookmark"
            className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            <Bookmark className="w-4 h-4 text-amber-600" />
            <span>{bookmarkCount} Soal Tersimpan</span>
          </Link>
        </div>

        {/* Active IN_PROGRESS Exam Banner */}
        {activeAttempt && (
          <div className="rounded-2xl bg-navy-900 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Sesi Ujian Sedang Berlangsung
                </p>
                <p className="text-base font-bold mt-0.5">
                  {activeAttempt.package?.title ||
                    (activeAttempt.duetRoom
                      ? `Duet Room: ${activeAttempt.duetRoom.title} (${activeAttempt.duetRoom.code})`
                      : "Tryout Acak Pintar 110 Soal")}
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Timer server tetap berjalan. Segera lanjutkan sebelum batas waktu berakhir.
                </p>
              </div>
            </div>
            <Link
              href={`/ujian/${activeAttempt.id}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-navy-950 font-extrabold text-sm shrink-0 transition-colors"
            >
              <span>Lanjutkan Ujian</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Quick Actions */}
        <section aria-label="Aksi Cepat">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              href="/tryout"
              className="group surface-card rounded-2xl p-5 hover:border-navy-900 dark:hover:border-sky-500 transition-all flex items-start justify-between gap-4"
            >
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white mb-3">
                  <ClipboardCheck className="w-5 h-5" />
                </span>
                <h2 className="text-base font-bold text-navy-900 dark:text-white group-hover:text-navy-700 dark:group-hover:text-sky-300">
                  Mulai Tryout CAT
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  110 soal · 100 menit · 10 paket &amp; Acak Pintar anti-contek.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-navy-900 dark:group-hover:text-sky-400 transition-all shrink-0 mt-1" />
            </Link>

            <Link
              href="/latihan"
              className="group surface-card rounded-2xl p-5 hover:border-emerald-600 transition-all flex items-start justify-between gap-4"
            >
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white mb-3">
                  <BookOpenCheck className="w-5 h-5" />
                </span>
                <h2 className="text-base font-bold text-navy-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                  Mulai Mode Latihan
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  Filter per sub-materi dengan kunci &amp; pembahasan seketika.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-emerald-700 transition-all shrink-0 mt-1" />
            </Link>

            <Link
              href="/duet"
              className="group surface-card rounded-2xl p-5 hover:border-crimson-600 transition-all flex items-start justify-between gap-4"
            >
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-crimson-600 text-white mb-3">
                  <Swords className="w-5 h-5" />
                </span>
                <h2 className="text-base font-bold text-navy-900 dark:text-white group-hover:text-crimson-600 dark:group-hover:text-red-400">
                  Buat / Gabung Duet
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  Adu skor real-time bareng teman dengan paket acak berbeda.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-crimson-600 transition-all shrink-0 mt-1" />
            </Link>
          </div>
        </section>

        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="surface-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Tryout Selesai</span>
              <TrendingUp className="w-4 h-4 text-navy-700 dark:text-sky-400" />
            </div>
            <p className="font-mono text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white mt-2 tabular-nums">
              {completedCount}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Sesi mandiri &amp; duet
            </p>
          </div>

          <div className="surface-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Skor Tertinggi</span>
              <Trophy className="w-4 h-4 text-amber-500" />
            </div>
            <p className="font-mono text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white mt-2 tabular-nums">
              {highestScore}
              <span className="text-sm font-semibold text-slate-400">/550</span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Total terbaik Anda
            </p>
          </div>

          <div className="surface-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Rata-rata Total</span>
              <Target className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="font-mono text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white mt-2 tabular-nums">
              {avgTwk + avgTiu + avgTkp}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              TWK {avgTwk} · TIU {avgTiu} · TKP {avgTkp}
            </p>
          </div>

          <div className="surface-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Status PG Terakhir</span>
              {lastAttempt ? (
                lastAttempt.isPassedPg ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-crimson-600" />
                )
              ) : (
                <Clock className="w-4 h-4 text-slate-400" />
              )}
            </div>
            <p
              className={`text-base sm:text-lg font-extrabold mt-2.5 leading-tight ${
                !lastAttempt
                  ? "text-slate-400"
                  : lastAttempt.isPassedPg
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-crimson-600 dark:text-red-400"
              }`}
            >
              {!lastAttempt
                ? "Belum Ada Sesi"
                : lastAttempt.isPassedPg
                ? "LULUS PG"
                : "BELUM LULUS"}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {lastAttempt ? `Skor ${lastAttempt.scoreTotal}/550` : "Mulai tryout pertama"}
            </p>
          </div>
        </section>

        {/* Subtest Averages & 3 Weakest Sub-Materi */}
        <div className="grid lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 surface-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Rata-rata Subtes vs Ambang Batas (PG)
              </h2>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                KepmenPANRB 674/2026
              </span>
            </div>

            <div className="space-y-4">
              {[
                {
                  label: "TWK — Tes Wawasan Kebangsaan",
                  score: avgTwk,
                  pg: SKD_RULES.STANDARD.PASSING_GRADE.TWK,
                  max: SKD_RULES.STANDARD.MAX_SCORE.TWK,
                  barColor: "bg-red-600",
                },
                {
                  label: "TIU — Tes Intelegensia Umum",
                  score: avgTiu,
                  pg: SKD_RULES.STANDARD.PASSING_GRADE.TIU,
                  max: SKD_RULES.STANDARD.MAX_SCORE.TIU,
                  barColor: "bg-blue-600",
                },
                {
                  label: "TKP — Tes Karakteristik Pribadi",
                  score: avgTkp,
                  pg: SKD_RULES.STANDARD.PASSING_GRADE.TKP,
                  max: SKD_RULES.STANDARD.MAX_SCORE.TKP,
                  barColor: "bg-teal-600",
                },
              ].map((row) => {
                const pct = Math.min(100, Math.round((row.score / row.max) * 100));
                const pgPct = Math.round((row.pg / row.max) * 100);
                const passed = row.score >= row.pg;
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs sm:text-sm gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {row.label}
                      </span>
                      <span className="font-mono font-bold shrink-0">
                        <span
                          className={
                            completedCount === 0
                              ? "text-slate-400"
                              : passed
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-crimson-600 dark:text-red-400"
                          }
                        >
                          {row.score}
                        </span>
                        <span className="text-slate-400 font-normal">
                          {" "}
                          / {row.max} (PG {row.pg})
                        </span>
                      </span>
                    </div>
                    <div className="relative h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.barColor} transition-all`}
                        style={{ width: `${pct}%` }}
                      />
                      <div
                        title={`Garis Ambang Batas ${row.pg}`}
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white"
                        style={{ left: `${pgPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-5 surface-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                3 Sub-Materi Terlemah
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Prioritas latihan berdasarkan akurasi sesi tryout Anda.
              </p>

              {weakestSubMateri.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-center">
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    Belum ada data analitik sub-materi
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Selesaikan minimal 1 sesi Tryout CAT untuk melihat peta kelemahan Anda.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {weakestSubMateri.map((item) => (
                    <div
                      key={`${item.kat}-${item.sub}`}
                      className="rounded-xl border border-slate-200 dark:border-slate-700/80 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {item.kat}
                          </span>
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {item.sub}
                          </p>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Akurasi {item.accuracy}% ({item.count} soal dikerjakan)
                        </p>
                      </div>
                      <Link
                        href={`/latihan?kat=${item.kat}&sub=${encodeURIComponent(item.sub)}`}
                        className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold shrink-0 transition-colors"
                      >
                        Latih
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/riwayat"
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-navy-900 dark:text-sky-400 hover:underline"
            >
              <span>Lihat seluruh riwayat &amp; grafik tren skor</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </section>
        </div>

        {/* Recent Attempts */}
        {submittedAttempts.length > 0 && (
          <section className="surface-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-navy-900 dark:text-white">
                Riwayat Tryout Terbaru
              </h2>
              <Link
                href="/riwayat"
                className="text-xs font-bold text-navy-900 dark:text-sky-400 hover:underline"
              >
                Semua Riwayat
              </Link>
            </div>

            <div className="space-y-3">
              {submittedAttempts.slice(0, 5).map((att) => (
                <Link
                  key={att.id}
                  href={`/hasil/${att.id}`}
                  className="block rounded-xl border border-slate-200 dark:border-slate-700/80 p-4 hover:border-navy-900 dark:hover:border-sky-500 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            att.isPassedPg
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                          }`}
                        >
                          {att.isPassedPg ? "LULUS PG" : "BELUM LULUS"}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {att.mode === "DUET"
                            ? `Duet ${att.duetRoom?.code || ""}`
                            : att.mode === "TRYOUT_ACAK"
                            ? "Tryout Acak"
                            : "Tryout Paket"}
                        </span>
                        {att.violationCount > 0 && (
                          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                            · {att.violationCount} peringatan anti-cheat
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-navy-900 dark:text-white mt-1 truncate">
                        {att.package?.title ||
                          att.duetRoom?.title ||
                          "Tryout Acak Pintar 110 Soal"}
                      </p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-4 font-mono text-xs">
                      <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <span>TWK {att.scoreTwk}</span>
                        <span>TIU {att.scoreTiu}</span>
                        <span>TKP {att.scoreTkp}</span>
                      </div>
                      <span className="text-base font-extrabold text-navy-900 dark:text-white">
                        {att.scoreTotal}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
