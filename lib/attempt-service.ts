import { prisma } from "./prisma";
import { evaluateAttemptScore } from "./skd-scoring";

/**
 * Authoritatively finalizes an attempt on the server:
 * - Evaluates official KepmenPANRB 674/2026 scores (TWK, TIU, TKP, Total, Passing Grade)
 * - Updates AttemptAnswer.pointsEarned for every question
 * - Updates DuetRoom status to FINISHED if all participants have submitted
 */
export async function finalizeAttempt(
  attemptId: string,
  reason: "MANUAL" | "TIMEOUT" | "VIOLATION_LIMIT" | "ADMIN_CLOSED" = "MANUAL"
) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      answers: true,
    },
  });

  if (!attempt) {
    throw new Error("Sesi ujian tidak ditemukan.");
  }

  if (attempt.status === "SUBMITTED") {
    return attempt;
  }

  const questionIds = Array.isArray(attempt.questionOrder)
    ? (attempt.questionOrder as string[])
    : [];

  const questions = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    select: {
      id: true,
      kat: true,
      sub: true,
      correctKey: true,
      scoreA: true,
      scoreB: true,
      scoreC: true,
      scoreD: true,
      scoreE: true,
    },
  });

  const evaluated = evaluateAttemptScore(questions, attempt.answers, attempt.totalQuestions);

  const now = new Date();
  const cappedEnd = now.getTime() > attempt.expiresAt.getTime() ? attempt.expiresAt : now;
  const durationUsedSec = Math.max(
    1,
    Math.min(
      attempt.durationSeconds,
      Math.round((cappedEnd.getTime() - attempt.startedAt.getTime()) / 1000)
    )
  );

  const integrityStatus =
    reason === "VIOLATION_LIMIT" || attempt.violationCount >= attempt.maxViolations
      ? "FLAGGED"
      : attempt.violationCount > 0
      ? "WARNING"
      : "CLEAN";

  const updated = await prisma.$transaction(async (tx) => {
    for (const ans of attempt.answers) {
      const pts = evaluated.pointsByQuestionId[ans.questionId] ?? 0;
      await tx.attemptAnswer.update({
        where: { id: ans.id },
        data: { pointsEarned: pts },
      });
    }

    const updatedAttempt = await tx.attempt.update({
      where: { id: attemptId },
      data: {
        status: "SUBMITTED",
        submittedAt: now,
        durationUsedSec,
        scoreTwk: evaluated.scoreTwk,
        scoreTiu: evaluated.scoreTiu,
        scoreTkp: evaluated.scoreTkp,
        scoreTotal: evaluated.scoreTotal,
        isPassedPg: evaluated.isPassedPg,
        integrityStatus,
        autoSubmitReason: reason,
      },
    });

    if (attempt.duetRoomId) {
      const answeredCount = attempt.answers.filter((a) => a.selectedOption !== null).length;
      await tx.duetParticipant.updateMany({
        where: { roomId: attempt.duetRoomId, userId: attempt.userId },
        data: {
          answeredCount,
          violationCount: attempt.violationCount,
        },
      });

      const remainingInProgress = await tx.attempt.count({
        where: {
          duetRoomId: attempt.duetRoomId,
          status: "IN_PROGRESS",
        },
      });

      if (remainingInProgress === 0) {
        await tx.duetRoom.update({
          where: { id: attempt.duetRoomId },
          data: {
            status: "FINISHED",
            finishedAt: now,
          },
        });
      }
    }

    return updatedAttempt;
  });

  return updated;
}

/**
 * Checks if an IN_PROGRESS attempt has passed its server expiresAt deadline and auto-submits it.
 */
export async function syncAttemptExpiration(attemptId: string) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    select: { id: true, status: true, expiresAt: true },
  });
  if (!attempt) return null;
  if (attempt.status === "IN_PROGRESS" && Date.now() >= attempt.expiresAt.getTime()) {
    return finalizeAttempt(attempt.id, "TIMEOUT");
  }
  return attempt;
}
