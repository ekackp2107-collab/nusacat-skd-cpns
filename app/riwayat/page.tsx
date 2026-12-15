import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";
import { HistoryClient } from "@/components/HistoryClient";

export const metadata = {
  title: "Riwayat Tryout & Grafik Tren Skor",
};

export const dynamic = "force-dynamic";

export default async function RiwayatPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const attempts = await prisma.attempt.findMany({
    where: { userId: user.id, status: "SUBMITTED" },
    orderBy: { submittedAt: "desc" },
    take: 50,
    include: {
      package: { select: { title: true } },
      duetRoom: { select: { title: true, code: true } },
    },
  });

  const serialized = attempts.map((a) => ({
    id: a.id,
    mode: a.mode,
    title:
      a.package?.title ||
      (a.duetRoom ? `Duet: ${a.duetRoom.title}` : "Tryout Acak Pintar 110 Soal"),
    duetRoomCode: a.duetRoom?.code ?? null,
    totalQuestions: a.totalQuestions,
    scoreTwk: a.scoreTwk,
    scoreTiu: a.scoreTiu,
    scoreTkp: a.scoreTkp,
    scoreTotal: a.scoreTotal,
    isPassedPg: a.isPassedPg,
    durationUsedSec: a.durationUsedSec,
    violationCount: a.violationCount,
    integrityStatus: a.integrityStatus,
    submittedAt: (a.submittedAt ?? a.updatedAt).toISOString(),
  }));

  return (
    <AppShell user={user}>
      <HistoryClient attempts={serialized} />
    </AppShell>
  );
}
