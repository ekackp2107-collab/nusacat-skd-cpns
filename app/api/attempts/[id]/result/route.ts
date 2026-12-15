import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { evaluateAttemptScore } from "@/lib/skd-scoring";
import { syncAttemptExpiration } from "@/lib/attempt-service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;
  await syncAttemptExpiration(id);

  const attempt = await prisma.attempt.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, targetInstansi: true } },
      package: { select: { code: true, title: true } },
      duetRoom: { select: { code: true, title: true } },
      answers: true,
      violations: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!attempt) {
    return NextResponse.json({ error: "Hasil tryout tidak ditemukan." }, { status: 404 });
  }

  if (attempt.userId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  // CRITICAL ANTI-CHEAT GUARD: NEVER reveal keys/explanations before SUBMITTED!
  if (attempt.status !== "SUBMITTED") {
    return NextResponse.json(
      { error: "Ujian masih berlangsung. Pembahasan baru tersedia setelah ujian selesai." },
      { status: 403 }
    );
  }

  const questionIds = Array.isArray(attempt.questionOrder)
    ? (attempt.questionOrder as string[])
    : [];

  const [questions, bookmarks] = await Promise.all([
    prisma.question.findMany({
      where: { id: { in: questionIds } },
    }),
    prisma.questionBookmark.findMany({
      where: { userId: user.id, questionId: { in: questionIds } },
      select: { questionId: true },
    }),
  ]);

  const bookmarkedSet = new Set(bookmarks.map((b) => b.questionId));
  const qById = new Map(questions.map((q) => [q.id, q]));
  const ansByQId = new Map(attempt.answers.map((a) => [a.questionId, a]));

  const evaluated = evaluateAttemptScore(questions, attempt.answers, attempt.totalQuestions);

  const reviewItems = questionIds
    .map((qId, idx) => {
      const q = qById.get(qId);
      if (!q) return null;
      const ans = ansByQId.get(qId);
      const pts = evaluated.pointsByQuestionId[qId] ?? 0;
      const selected = ans?.selectedOption ?? null;

      return {
        index: idx + 1,
        id: q.id,
        externalId: q.externalId,
        kat: q.kat,
        sub: q.sub,
        q: q.q,
        pre: q.pre,
        imageUrl: q.imageUrl,
        o: {
          A: q.optionA,
          B: q.optionB,
          C: q.optionC,
          D: q.optionD,
          E: q.optionE,
        },
        k: q.correctKey,
        s:
          q.kat === "TKP"
            ? {
                A: q.scoreA ?? 0,
                B: q.scoreB ?? 0,
                C: q.scoreC ?? 0,
                D: q.scoreD ?? 0,
                E: q.scoreE ?? 0,
              }
            : null,
        p: q.explanation,
        selectedOption: selected,
        isFlagged: ans?.isFlagged ?? false,
        pointsEarned: pts,
        timeSpentSec: ans?.timeSpentSec ?? 0,
        isBookmarked: bookmarkedSet.has(q.id),
      };
    })
    .filter(Boolean);

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      mode: attempt.mode,
      packageCode: attempt.package?.code ?? null,
      packageTitle: attempt.package?.title ?? null,
      duetRoomCode: attempt.duetRoom?.code ?? null,
      duetRoomTitle: attempt.duetRoom?.title ?? null,
      totalQuestions: attempt.totalQuestions,
      durationSeconds: attempt.durationSeconds,
      durationUsedSec: attempt.durationUsedSec,
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
      scoreTwk: attempt.scoreTwk,
      scoreTiu: attempt.scoreTiu,
      scoreTkp: attempt.scoreTkp,
      scoreTotal: attempt.scoreTotal,
      pgTwk: evaluated.pgTwk,
      pgTiu: evaluated.pgTiu,
      pgTkp: evaluated.pgTkp,
      passedTwk: evaluated.passedTwk,
      passedTiu: evaluated.passedTiu,
      passedTkp: evaluated.passedTkp,
      isPassedPg: attempt.isPassedPg,
      violationCount: attempt.violationCount,
      maxViolations: attempt.maxViolations,
      integrityStatus: attempt.integrityStatus,
      autoSubmitReason: attempt.autoSubmitReason,
      participantName: attempt.user.name,
      targetInstansi: attempt.user.targetInstansi,
    },
    subMateriStats: evaluated.subMateriStats,
    violations: attempt.violations,
    questions: reviewItems,
  });
}
