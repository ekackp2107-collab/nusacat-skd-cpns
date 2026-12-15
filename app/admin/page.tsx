import Link from "next/link";
import {
  Database,
  Package,
  Users,
  Swords,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  UploadCloud,
  ArrowRight,
  Activity,
} from "lucide-react";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Dashboard Admin Panel",
};

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalActiveQ,
    totalDraftQ,
    byKat,
    bySub,
    totalPackages,
    activePackages,
    totalUsers,
    attemptsToday,
    totalAttempts,
    duetsToday,
    activeDuets,
    violationsToday,
    totalViolations,
  ] = await Promise.all([
    prisma.question.count({ where: { isActive: true } }),
    prisma.question.count({ where: { isActive: false } }),
    prisma.question.groupBy({
      by: ["kat"],
      where: { isActive: true },
      _count: { _all: true },
    }),
    prisma.question.groupBy({
      by: ["kat", "sub"],
      where: { isActive: true },
      _count: { _all: true },
      orderBy: [{ kat: "asc" }, { sub: "asc" }],
    }),
    prisma.tryoutPackage.count(),
    prisma.tryoutPackage.count({ where: { isActive: true } }),
    prisma.user.count(),
    prisma.attempt.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.attempt.count(),
    prisma.duetRoom.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.duetRoom.count({ where: { status: { in: ["WAITING", "IN_PROGRESS"] } } }),
    prisma.attemptViolation.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.attemptViolation.count(),
  ]);

  const catCounts = { TWK: 0, TIU: 0, TKP: 0 };
  for (const row of byKat) catCounts[row.kat] = row._count._all;

  const healthWarnings: string[] = [];
  if (catCounts.TWK < 300) {
    healthWarnings.push(`Bank soal TWK aktif (${catCounts.TWK}) di bawah target 10 paket (300).`);
  }
  if (catCounts.TIU < 350) {
    healthWarnings.push(`Bank soal TIU aktif (${catCounts.TIU}) di bawah target 10 paket (350).`);
  }
  if (catCounts.TKP < 450) {
    healthWarnings.push(`Bank soal TKP aktif (${catCounts.TKP}) di bawah target 10 paket (450).`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-600 dark:text-amber-400">
            Ringkasan Sistem
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-1">
            Dashboard Pengelola CAT
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/soal/tambah"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs sm:text-sm font-bold"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Tambah Soal</span>
          </Link>
          <Link
            href="/admin/soal/import"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-bold hover:bg-slate-50"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Import JSON/CSV</span>
          </Link>
        </div>
      </div>

      {/* Bank Soal Health Banner */}
      <div
        className={`rounded-2xl p-4 sm:p-5 border flex items-start gap-3 ${
          healthWarnings.length === 0
            ? "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
            : "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200"
        }`}
      >
        {healthWarnings.length === 0 ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        )}
        <div className="text-xs sm:text-sm space-y-1">
          <p className="font-extrabold">
            {healthWarnings.length === 0
              ? "Kesehatan Bank Soal: OPTIMAL (Siap ≥ 10 Paket Penuh 110 Soal)"
              : "Perhatian: Kuota Bank Soal Perlu Ditambah"}
          </p>
          {healthWarnings.length === 0 ? (
            <p className="opacity-85">
              TWK {catCounts.TWK}/300 · TIU {catCounts.TIU}/350 · TKP {catCounts.TKP}/450 (
              {totalDraftQ} draft nonaktif).
            </p>
          ) : (
            <ul className="list-disc pl-4 space-y-0.5">
              {healthWarnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Top KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Soal Aktif</span>
            <Database className="w-4 h-4 text-navy-700 dark:text-sky-400" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white mt-2">
            {totalActiveQ.toLocaleString("id-ID")}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            TWK {catCounts.TWK} · TIU {catCounts.TIU} · TKP {catCounts.TKP}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Paket Tryout</span>
            <Package className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white mt-2">
            {activePackages}
            <span className="text-sm font-semibold text-slate-400">/{totalPackages}</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Paket aktif peserta</p>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total User</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white mt-2">
            {totalUsers}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Peserta &amp; Admin</p>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Sesi Hari Ini</span>
            <Activity className="w-4 h-4 text-teal-600" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white mt-2">
            {attemptsToday}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Total: {totalAttempts} · Duet: {duetsToday} ({activeDuets} aktif)
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Log Anti-Cheat</span>
            <ShieldAlert className="w-4 h-4 text-crimson-600" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-extrabold text-crimson-600 dark:text-red-400 mt-2">
            {violationsToday}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Hari ini · Total {totalViolations} catatan
          </p>
        </div>
      </section>

      {/* Sub-Materi Breakdown */}
      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-navy-900 dark:text-white">
              Distribusi Bank Soal per Sub-Materi ({bySub.length} Sub-Materi)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Audit sebaran kisi-kisi KepmenPANRB No. 674/2026 di seluruh pool soal aktif.
            </p>
          </div>
          <Link
            href="/admin/soal"
            className="inline-flex items-center gap-1 text-xs font-bold text-navy-900 dark:text-sky-400 hover:underline shrink-0"
          >
            <span>Kelola Soal</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {(["TWK", "TIU", "TKP"] as const).map((kat) => {
            const list = bySub.filter((s) => s.kat === kat);
            const maxVal = Math.max(1, ...list.map((l) => l._count._all));
            return (
              <div
                key={kat}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-navy-900 dark:text-white">
                    {kat}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-500">
                    {catCounts[kat]} soal
                  </span>
                </div>
                <div className="space-y-2">
                  {list.map((item) => (
                    <div key={item.sub} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-700 dark:text-slate-300 truncate pr-2">
                          {item.sub}
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white shrink-0">
                          {item._count._all}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            kat === "TWK"
                              ? "bg-red-600"
                              : kat === "TIU"
                              ? "bg-blue-600"
                              : "bg-teal-600"
                          }`}
                          style={{ width: `${Math.round((item._count._all / maxVal) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Admin Shortcuts */}
      <section className="grid sm:grid-cols-3 gap-4">
        <Link
          href="/admin/paket"
          className="surface-card rounded-2xl p-5 hover:border-navy-900 dark:hover:border-sky-500 transition-colors flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <Package className="w-5 h-5 text-emerald-600" />
            <div>
              <p className="text-sm font-bold text-navy-900 dark:text-white">Manajemen Paket</p>
              <p className="text-xs text-slate-500">Audit 30/35/45 &amp; auto-generate</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href="/admin/users"
          className="surface-card rounded-2xl p-5 hover:border-navy-900 dark:hover:border-sky-500 transition-colors flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-sm font-bold text-navy-900 dark:text-white">Manajemen User</p>
              <p className="text-xs text-slate-500">Role, blokir &amp; reset password</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href="/admin/duet"
          className="surface-card rounded-2xl p-5 hover:border-navy-900 dark:hover:border-sky-500 transition-colors flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <Swords className="w-5 h-5 text-crimson-600" />
            <div>
              <p className="text-sm font-bold text-navy-900 dark:text-white">Monitor Duet &amp; Log</p>
              <p className="text-xs text-slate-500">Pantau room &amp; pelanggaran CAT</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>
      </section>
    </div>
  );
}
