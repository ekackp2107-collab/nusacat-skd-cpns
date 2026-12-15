import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { syncAttemptExpiration } from "@/lib/attempt-service";
import type { OptionKey } from "@/lib/constants";

/**
 * ZERO-LEAKAGE CAT EXAM PAYLOAD:
 * While attempt.status === 'IN_PROGRESS', this endpoint NEVER selects or transmits
 * correctKey (k), TKP scores (scoreA..E), or explanation (p) to the client!
 */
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
      package: { select: { code: true, title: true } },
      duetRoom: {
        select: {
          id: true,
          code: true,
          title: true,
          status: true,
          randomMode: true,
          antiCheatStrict: true,
          participants: {
            include: {
              user: { select: { id: true, name: true } },
              attempt: { select: { status: true } },
            },
            orderBy: { joinedAt: "asc" },
          },
        },
      },
      answers: {
        select: {
          questionId: true,
          questionIndex: true,
          selectedOption: true,
          isFlagged: true,
          timeSpentSec: true,
        },
      },
      violations: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          type: true,
          severity: true,
          detail: true,
          questionIndex: true,
          createdAt: true,
        },
      },
    },
  });

  if (!attempt) {
    return NextResponse.json({ error: "Sesi ujian tidak ditemukan." }, { status: 404 });
  }

  if (attempt.userId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak untuk sesi ujian ini." }, { status: 403 });
  }

  if (attempt.status === "SUBMITTED") {
    return NextResponse.json({
      status: "SUBMITTED",
      attemptId: attempt.id,
      duetRoomCode: attempt.duetRoom?.code ?? null,
      autoSubmitReason: attempt.autoSubmitReason,
    });
  }

  const questionIds = Array.isArray(attempt.questionOrder)
    ? (attempt.questionOrder as string[])
    : [];

  // STRICT SELECT: ZERO answer keys, ZERO TKP weights, ZERO explanations
  const rawQuestions = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    select: {
      id: true,
      externalId: true,
      kat: true,
      sub: true,
      q: true,
      pre: true,
      imageUrl: true,
      optionA: true,
      optionB: true,
      optionC: true,
      optionD: true,
      optionE: true,
    },
  });

  const qById = new Map(rawQuestions.map((q) => [q.id, q]));
  const optionOrderMap = (attempt.optionOrderMap ?? null) as Record<string, OptionKey[]> | null;

  const orderedQuestions = questionIds
    .map((qId, idx) => {
      const q = qById.get(qId);
      if (!q) return null;

      const displayOrder: OptionKey[] =
        optionOrderMap?.[qId] && optionOrderMap[qId].length === 5
          ? optionOrderMap[qId]
          : ["A", "B", "C", "D", "E"];

      const rawOptions: Record<OptionKey, string> = {
        A: q.optionA,
        B: q.optionB,
        C: q.optionC,
        D: q.optionD,
        E: q.optionE,
      };

      return {
        index: idx + 1,
        id: q.id,
        kat: q.kat,
        sub: q.sub,
        q: q.q,
        pre: q.pre,
        imageUrl: q.imageUrl,
        options: displayOrder.map((origKey, optIdx) => ({
          displayLabel: (["A", "B", "C", "D", "E"] as OptionKey[])[optIdx],
          valueKey: origKey,
          text: rawOptions[origKey],
        })),
      };
    })
    .filter(Boolean);

  const answersByQuestionId: Record<
    string,
    { selectedOption: string | null; isFlagged: boolean; timeSpentSec: number }
  > = {};
  for (const a of attempt.answers) {
    answersByQuestionId[a.questionId] = {
      selectedOption: a.selectedOption,
      isFlagged: a.isFlagged,
      timeSpentSec: a.timeSpentSec,
    };
  }

  return NextResponse.json(
    {
      status: "IN_PROGRESS",
      serverNow: new Date().toISOString(),
      attempt: {
        id: attempt.id,
        mode: attempt.mode,
        packageTitle: attempt.package?.title ?? null,
        totalQuestions: attempt.totalQuestions,
        durationSeconds: attempt.durationSeconds,
        startedAt: attempt.startedAt.toISOString(),
        expiresAt: attempt.expiresAt.toISOString(),
        antiCheatEnabled: attempt.antiCheatEnabled,
        violationCount: attempt.violationCount,
        maxViolations: attempt.maxViolations,
        integrityStatus: attempt.integrityStatus,
        participantName: user.name,
        participantEmail: user.email,
      },
      duetRoom: attempt.duetRoom
        ? {
            code: attempt.duetRoom.code,
            title: attempt.duetRoom.title,
            randomMode: attempt.duetRoom.randomMode,
            participants: attempt.duetRoom.participants.map((p) => ({
              userId: p.user.id,
              name: p.user.name,
              answeredCount: p.answeredCount,
              violationCount: p.violationCount,
              isFinished: p.attempt?.status === "SUBMITTED",
            })),
          }
        : null,
      questions: orderedQuestions,
      answers: answersByQuestionId,
      recentViolations: attempt.violations,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
