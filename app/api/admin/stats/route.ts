import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalActiveQuestions,
    totalDraftQuestions,
    byCategory,
    bySubMateri,
    totalPackages,
    activePackages,
    totalUsers,
    activeUsers,
    attemptsToday,
    totalAttempts,
    duetsToday,
    activeDuets,
    totalViolations,
    violationsToday,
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
    prisma.user.count({ where: { isActive: true } }),
    prisma.attempt.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.attempt.count(),
    prisma.duetRoom.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.duetRoom.count({ where: { status: { in: ["WAITING", "IN_PROGRESS"] } } }),
    prisma.attemptViolation.count(),
    prisma.attemptViolation.count({ where: { createdAt: { gte: startOfToday } } }),
  ]);

  const catCounts = { TWK: 0, TIU: 0, TKP: 0 };
  for (const row of byCategory) {
    catCounts[row.kat] = row._count._all;
  }

  // Health check for minimum 10 packages (300 TWK, 350 TIU, 450 TKP)
  const healthWarnings: string[] = [];
  if (catCounts.TWK < 300) {
    healthWarnings.push(`Soal TWK aktif (${catCounts.TWK}) di bawah target 10 paket (300 soal).`);
  }
  if (catCounts.TIU < 350) {
    healthWarnings.push(`Soal TIU aktif (${catCounts.TIU}) di bawah target 10 paket (350 soal).`);
  }
  if (catCounts.TKP < 450) {
    healthWarnings.push(`Soal TKP aktif (${catCounts.TKP}) di bawah target 10 paket (450 soal).`);
  }

  return NextResponse.json({
    questions: {
      totalActive: totalActiveQuestions,
      totalDraft: totalDraftQuestions,
      twk: catCounts.TWK,
      tiu: catCounts.TIU,
      tkp: catCounts.TKP,
      bySubMateri: bySubMateri.map((s) => ({
        kat: s.kat,
        sub: s.sub,
        count: s._count._all,
      })),
    },
    packages: { total: totalPackages, active: activePackages },
    users: { total: totalUsers, active: activeUsers },
    activity: {
      attemptsToday,
      totalAttempts,
      duetsToday,
      activeDuets,
      totalViolations,
      violationsToday,
    },
    health: {
      isHealthy: healthWarnings.length === 0,
      warnings: healthWarnings,
    },
  });
}
