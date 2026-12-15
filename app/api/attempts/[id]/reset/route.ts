import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import {
  generateOptionOrderMap,
  generateSmartRandomQuestionOrder,
} from "@/lib/random-paket";
import { SKD_RULES } from "@/lib/constants";

/**
 * POST /api/attempts/[id]/reset
 * Resets a solo tryout attempt (IN_PROGRESS or SUBMITTED) from scratch:
 * - Deletes abandoned IN_PROGRESS attempt (keeps SUBMITTED history intact)
 * - Draws a brand-new 110-question random set (30 TWK + 35 TIU + 45 TKP)
 *   from all 1,100+ active questions, strictly excluding the previous attempt's questions
 * - Shuffles both question order (mixed) and A-E option positions
 * - Starts a fresh 100-minute server countdown
 */
export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;

  try {
    const oldAttempt = await prisma.attempt.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        mode: true,
        packageId: true,
        status: true,
        questionOrder: true,
        durationSeconds: true,
        antiCheatEnabled: true,
        maxViolations: true,
      },
    });

    if (!oldAttempt) {
      return NextResponse.json({ error: "Sesi ujian tidak ditemukan." }, { status: 404 });
    }
    if (oldAttempt.userId !== user.id) {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }
    if (oldAttempt.mode === "DUET" && oldAttempt.status === "IN_PROGRESS") {
      return NextResponse.json(
        { error: "Sesi Duet yang sedang berjalan tidak dapat di-reset." },
        { status: 400 }
      );
    }

    const oldIds = new Set<string>(
      Array.isArray(oldAttempt.questionOrder)
        ? (oldAttempt.questionOrder as string[])
        : []
    );

    // Draw completely fresh random 110 questions from the entire 1,100+ pool excluding oldIds
    const newQuestionIds = await generateSmartRandomQuestionOrder({
      userId: user.id,
      totalQuestions: 110,
      excludeQuestionIds: oldIds,
      mixAllCategories: true,
    });
    const newOptionOrderMap = generateOptionOrderMap(newQuestionIds);

    const durationSeconds =
      oldAttempt.durationSeconds || SKD_RULES.STANDARD.DURATION_SECONDS;
    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + durationSeconds * 1000);

    const newAttempt = await prisma.$transaction(async (tx) => {
      // Remove abandoned IN_PROGRESS attempt so user starts clean from zero
      if (oldAttempt.status === "IN_PROGRESS") {
        await tx.attempt.delete({ where: { id: oldAttempt.id } });
      }

      return tx.attempt.create({
        data: {
          userId: user.id,
          mode: oldAttempt.mode === "DUET" ? "TRYOUT_ACAK" : oldAttempt.mode,
          packageId: oldAttempt.mode === "TRYOUT_PAKET" ? oldAttempt.packageId : null,
          status: "IN_PROGRESS",
          questionOrder: newQuestionIds,
          optionOrderMap: newOptionOrderMap,
          totalQuestions: newQuestionIds.length,
          durationSeconds,
          startedAt,
          expiresAt,
          antiCheatEnabled: oldAttempt.antiCheatEnabled,
          maxViolations: oldAttempt.maxViolations,
          integrityStatus: "CLEAN",
        },
        select: {
          id: true,
          startedAt: true,
          expiresAt: true,
          totalQuestions: true,
          durationSeconds: true,
        },
      });
    });

    return NextResponse.json({ attempt: newAttempt }, { status: 201 });
  } catch (error) {
    console.error("Reset attempt error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal mereset ujian." },
      { status: 400 }
    );
  }
}
