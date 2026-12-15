import Link from "next/link";
import { redirect } from "next/navigation";
import { Swords, Plus, KeyRound, Users, Clock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";

export const metadata = {
  title: "Duet Room",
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
      <div className="space-y-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">
            Duet Room
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Adu skor real-time · Soal acak anti-contek.
          </p>
        </div>

        {/* Side-by-Side 2-Col Action Cards on Mobile */}
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/duet/buat"
            className="rounded-2xl bg-navy-900 hover:bg-navy-800 text-white p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-xs transition-colors"
          >
            <span className="h-9 w-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold">Buat Room</h2>
              <p className="text-[11px] text-slate-300 mt-0.5">Dapat kode 6 digit.</p>
            </div>
          </Link>

          <Link
            href="/duet/gabung"
            className="surface-card rounded-2xl p-4 sm:p-5 hover:border-crimson-600 flex flex-col justify-between gap-3 transition-colors"
          >
            <span className="h-9 w-9 rounded-xl bg-crimson-50 dark:bg-red-950/60 text-crimson-600 dark:text-red-400 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-navy-900 dark:text-white">
                Gabung
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Masukkan kode room.
              </p>
            </div>
          </Link>
        </div>

        {/* Rooms List */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-navy-900 dark:text-white">
            Room Anda ({rooms.length})
          </h2>

          {rooms.length === 0 ? (
            <div className="surface-card rounded-2xl p-6 text-center space-y-1.5">
              <Swords className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Belum ada room duet.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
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
                    ? "Lobby"
                    : room.status === "IN_PROGRESS"
                    ? "Berjalan"
                    : "Selesai";

                return (
                  <Link
                    key={room.id}
                    href={href}
                    className="surface-card rounded-2xl p-4 hover:border-navy-900 dark:hover:border-sky-500 transition-colors space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold tracking-widest px-2 py-0.5 rounded bg-navy-900 text-white">
                        {room.code}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${statusBadge}`}>
                        {statusText}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-navy-900 dark:text-white truncate">
                      {room.title}
                    </h3>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {room.participants.length}/{room.maxParticipants}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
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
