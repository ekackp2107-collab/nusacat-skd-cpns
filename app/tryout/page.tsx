import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";
import { TryoutHubClient } from "@/components/TryoutHubClient";

export const metadata = {
  title: "Tryout CAT BKN (110 Soal / 100 Menit)",
};

export const dynamic = "force-dynamic";

export default async function TryoutPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [packages, groupedQuestions, userAttempts, activeAttempt, totalActiveQuestions] =
    await Promise.all([
      prisma.tryoutPackage.findMany({
        where: { isActive: true },
        orderBy: { code: "asc" },
      }),
      prisma.question.groupBy({
        by: ["paketCode", "kat"],
        where: { isActive: true, paketCode: { not: null } },
        _count: { _all: true },
      }),
      prisma.attempt.findMany({
        where: { userId: user.id, status: "SUBMITTED", packageId: { not: null } },
        select: { packageId: true, scoreTotal: true, isPassedPg: true },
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
      prisma.question.count({ where: { isActive: true } }),
    ]);

  const compMap = new Map<string, { TWK: number; TIU: number; TKP: number }>();
  for (const row of groupedQuestions) {
    if (!row.paketCode) continue;
    const cur = compMap.get(row.paketCode) ?? { TWK: 0, TIU: 0, TKP: 0 };
    cur[row.kat] = row._count._all;
    compMap.set(row.paketCode, cur);
  }

  const enrichedPackages = await Promise.all(
    packages.map(async (pkg) => {
      let composition = compMap.get(pkg.code) ?? { TWK: 0, TIU: 0, TKP: 0 };
      if (Array.isArray(pkg.questionIds) && pkg.questionIds.length > 0) {
        const ids = pkg.questionIds.filter((x): x is string => typeof x === "string");
        const qs = await prisma.question.groupBy({
          by: ["kat"],
          where: { id: { in: ids }, isActive: true },
          _count: { _all: true },
        });
        composition = { TWK: 0, TIU: 0, TKP: 0 };
        for (const q of qs) composition[q.kat] = q._count._all;
      }

      const myAttempts = userAttempts.filter((a) => a.packageId === pkg.id);
      const bestScore = myAttempts.length
        ? Math.max(...myAttempts.map((a) => a.scoreTotal))
        : null;
      const everPassed = myAttempts.some((a) => a.isPassedPg);

      return {
        id: pkg.id,
        code: pkg.code,
        title: pkg.title,
        description: pkg.description,
        durationSeconds: pkg.durationSeconds,
        composition,
        userAttempts: myAttempts.length,
        bestScore,
        everPassed,
      };
    })
  );

  return (
    <AppShell user={user}>
      <TryoutHubClient
        packages={enrichedPackages}
        totalActiveQuestions={totalActiveQuestions}
        activeAttempt={
          activeAttempt
            ? {
                id: activeAttempt.id,
                mode: activeAttempt.mode,
                title:
                  activeAttempt.package?.title ||
                  (activeAttempt.duetRoom
                    ? `Duet: ${activeAttempt.duetRoom.title} (${activeAttempt.duetRoom.code})`
                    : "Tryout Acak Pintar 110 Soal"),
                expiresAt: activeAttempt.expiresAt.toISOString(),
              }
            : null
        }
      />
    </AppShell>
  );
}
