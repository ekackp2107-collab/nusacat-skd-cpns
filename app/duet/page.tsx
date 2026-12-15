import Link from "next/link";
import { redirect } from "next/navigation";
import { Swords, Plus, KeyRound, Users, Clock, ArrowRight, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";

export const metadata = {
  title: "Duet / Battle Room SKD CPNS",
};

export const dynamic = "force-dynamic";

export default async function DuetHubPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const rooms = await prisma.duetRoom.findMany({
    where: {
      participants: { some: { userId: user.id } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: {
      host: { select: { name: true } },
      participants: {
        include: {
          attempt: { select: { id: true, status: true, scoreTotal: true, isPassedPg: true } },
        },
      },
    },
  });

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-crimson-600 dark:text-red-400">
            Mode 3 · Real-Time Battle SKD
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-1">
            Duet / Battle Room Tryout CPNS
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Tantang teman belajar 1v1 atau grup mini hingga 10 orang. Paket soal diacak independen
            per peserta (tetap 30 TWK + 35 TIU + 45 TKP) sehingga adil dan anti-contek.
          </p>
        </div>

        {/* Two Primary Actions */}
        <div className="grid sm:grid-cols-2 gap-4">
          <Link
            href="/duet/buat"
            className="group rounded-2xl bg-navy-900 hover:bg-navy-800 text-white p-6 flex flex-col justify-between gap-4 shadow-md transition-colors"
          >
            <div className="flex items-start justify-between">
              <span className="h-11 w-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Plus className="w-6 h-6" />
              </span>
              <ArrowRight className="w-5 h-5 text-white/70 group-hover:translate-x-1 transition-transform" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold">Buat Room Duet Baru</h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Atur format 110 soal/100m atau Sprint 55 soal/50m, dapatkan kode 6 karakter &amp;
                link undangan instan.
              </p>
            </div>
          </Link>

          <Link
            href="/duet/gabung"
            className="group surface-card rounded-2xl p-6 hover:border-crimson-600 flex flex-col justify-between gap-4 transition-colors"
          >
            <div className="flex items-start justify-between">
              <span className="h-11 w-11 rounded-xl bg-crimson-50 dark:bg-red-950/60 text-crimson-600 dark:text-red-400 flex items-center justify-center">
                <KeyRound className="w-6 h-6" />
              </span>
              <ArrowRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 group-hover:text-crimson-600 transition-all" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-navy-900 dark:text-white">
                Gabung Room dengan Kode
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                Masukkan 6 karakter kode undangan dari Host untuk masuk ke Lobby Room bersama.
              </p>
            </div>
          </Link>
        </div>

        {/* Anti-Cheat Highlight */}
        <div className="surface-card rounded-2xl p-4 sm:p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong>Keadilan &amp; Anti-Kecurangan Duet:</strong> Pada mode default{" "}
            <em>Soal Acak Berbeda per Peserta</em>, setiap peserta mendapat kombinasi unik dari
            1.100+ bank soal namun komposisi subtes identik. Selama ujian berlangsung, hanya jumlah
            soal terjawab yang tampil — skor baru terbuka di papan skor akhir.
          </p>
        </div>

        {/* User's Recent & Active Duet Rooms */}
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-navy-900 dark:text-white">
            Room Duet Anda ({rooms.length})
          </h2>

          {rooms.length === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center space-y-2">
              <Swords className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Belum ada riwayat Room Duet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Buat room pertama Anda atau gabung ke room teman menggunakan kode 6 karakter.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {rooms.map((room) => {
                const me = room.participants.find((p) => p.userId === user.id);
                const href =
                  room.status === "FINISHED" || me?.attempt?.status === "SUBMITTED"
                    ? `/duet/${room.code}/hasil`
                    : room.status === "IN_PROGRESS" && me?.attemptId
                    ? `/ujian/${me.attemptId}`
                    : `/duet/${room.code}`;

                const statusBadge =
                  room.status === "WAITING"
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    : room.status === "IN_PROGRESS"
                    ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                    : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300";

                const statusText =
                  room.status === "WAITING"
                    ? "Menunggu di Lobby"
                    : room.status === "IN_PROGRESS"
                    ? "Sedang Berlangsung"
                    : "Selesai";

                return (
                  <Link
                    key={room.id}
                    href={href}
                    className="surface-card rounded-2xl p-5 hover:border-navy-900 dark:hover:border-sky-500 transition-colors space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-extrabold tracking-widest px-2.5 py-1 rounded-lg bg-navy-900 text-white">
                        {room.code}
                      </span>
                      <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${statusBadge}`}>
                        {statusText}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-navy-900 dark:text-white truncate">
                        {room.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Host: {room.host.name} ·{" "}
                        {room.randomMode === "DIFFERENT_RANDOM_PER_USER"
                          ? "Soal Acak Berbeda"
                          : "Set Sama Urutan Acak"}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {room.participants.length}/{room.maxParticipants} peserta
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Clock className="w-3.5 h-3.5" />
                        {room.totalQuestions} soal · {Math.round(room.durationSeconds / 60)}m
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
