import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { saveAnswerSchema } from "@/lib/validation";
import { finalizeAttempt } from "@/lib/attempt-service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = saveAnswerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Format jawaban tidak valid." },
        { status: 400 }
      );
    }

    const attempt = await prisma.attempt.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        status: true,
        expiresAt: true,
        questionOrder: true,
        duetRoomId: true,
      },
    });

    if (!attempt) {
      return NextResponse.json({ error: "Sesi ujian tidak ditemukan." }, { status: 404 });
    }
    if (attempt.userId !== user.id) {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }
    if (attempt.status === "SUBMITTED") {
      return NextResponse.json({ status: "SUBMITTED", error: "Ujian sudah selesai." }, { status: 409 });
    }

    // Server-authoritative deadline enforcement (with 3-second network jitter grace)
    if (Date.now() > attempt.expiresAt.getTime() + 3000) {
      await finalizeAttempt(attempt.id, "TIMEOUT");
      return NextResponse.json(
        { status: "SUBMITTED", autoSubmitted: true, reason: "TIMEOUT" },
        { status: 409 }
      );
    }

    const questionOrder = Array.isArray(attempt.questionOrder)
      ? (attempt.questionOrder as string[])
      : [];
    const idx = questionOrder.indexOf(parsed.data.questionId);
    if (idx === -1) {
      return NextResponse.json(
        { error: "Soal tidak termasuk dalam sesi ujian ini." },
        { status: 400 }
      );
    }

    const existing = await prisma.attemptAnswer.findUnique({
      where: {
        attemptId_questionId: {
          attemptId: attempt.id,
          questionId: parsed.data.questionId,
        },
      },
    });

    const nextSelected =
      parsed.data.selectedOption !== undefined
        ? parsed.data.selectedOption
        : existing?.selectedOption ?? null;

    const nextFlagged =
      parsed.data.isFlagged !== undefined
        ? parsed.data.isFlagged
        : existing?.isFlagged ?? false;

    const delta = parsed.data.timeSpentDeltaSec ?? 0;

    await prisma.attemptAnswer.upsert({
      where: {
        attemptId_questionId: {
          attemptId: attempt.id,
          questionId: parsed.data.questionId,
        },
      },
      update: {
        selectedOption: nextSelected,
        isFlagged: nextFlagged,
        timeSpentSec: { increment: delta },
      },
      create: {
        attemptId: attempt.id,
        questionId: parsed.data.questionId,
        questionIndex: idx + 1,
        selectedOption: nextSelected,
        isFlagged: nextFlagged,
        timeSpentSec: delta,
      },
    });

    await prisma.attempt.update({
      where: { id: attempt.id },
      data: { lastActiveAt: new Date() },
    });

    let answeredCount: number | undefined;
    if (attempt.duetRoomId) {
      answeredCount = await prisma.attemptAnswer.count({
        where: {
          attemptId: attempt.id,
          selectedOption: { not: null },
        },
      });
      await prisma.duetParticipant.updateMany({
        where: { roomId: attempt.duetRoomId, userId: user.id },
        data: { answeredCount },
      });
    }

    return NextResponse.json({
      saved: true,
      savedAt: new Date().toISOString(),
      answeredCount,
    });
  } catch (error) {
    console.error("Save answer error:", error);
    return NextResponse.json({ error: "Gagal menyimpan jawaban." }, { status: 500 });
  }
}
