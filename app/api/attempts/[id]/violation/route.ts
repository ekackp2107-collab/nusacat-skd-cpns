import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { violationSchema } from "@/lib/validation";
import { VIOLATION_META } from "@/lib/constants";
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
    const parsed = violationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Payload pelanggaran tidak valid." }, { status: 400 });
    }

    const attempt = await prisma.attempt.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        status: true,
        antiCheatEnabled: true,
        violationCount: true,
        maxViolations: true,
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
      return NextResponse.json({ status: "SUBMITTED", autoSubmitted: false });
    }

    const meta = VIOLATION_META[parsed.data.type];
    const isStrike = meta?.isStrike ?? true;

    await prisma.attemptViolation.create({
      data: {
        attemptId: attempt.id,
        userId: user.id,
        type: parsed.data.type,
        severity: isStrike ? "HIGH" : "LOW",
        detail: parsed.data.detail || meta?.description || null,
        questionIndex: parsed.data.questionIndex ?? null,
      },
    });

    const nextCount = isStrike ? attempt.violationCount + 1 : attempt.violationCount;
    const nextIntegrity =
      nextCount >= attempt.maxViolations
        ? "FLAGGED"
        : nextCount > 0
        ? "WARNING"
        : "CLEAN";

    await prisma.attempt.update({
      where: { id: attempt.id },
      data: {
        violationCount: nextCount,
        integrityStatus: nextIntegrity,
      },
    });

    if (attempt.duetRoomId && isStrike) {
      await prisma.duetParticipant.updateMany({
        where: { roomId: attempt.duetRoomId, userId: user.id },
        data: { violationCount: nextCount },
      });
    }

    // Enforce auto-submit if strict anti-cheat strike limit reached
    if (attempt.antiCheatEnabled && isStrike && nextCount >= attempt.maxViolations) {
      await finalizeAttempt(attempt.id, "VIOLATION_LIMIT");
      return NextResponse.json({
        recorded: true,
        isStrike,
        violationCount: nextCount,
        maxViolations: attempt.maxViolations,
        autoSubmitted: true,
        reason: "VIOLATION_LIMIT",
      });
    }

    return NextResponse.json({
      recorded: true,
      isStrike,
      violationCount: nextCount,
      maxViolations: attempt.maxViolations,
      remainingStrikes: Math.max(0, attempt.maxViolations - nextCount),
      autoSubmitted: false,
    });
  } catch (error) {
    console.error("Violation log error:", error);
    return NextResponse.json({ error: "Gagal mencatat log pengawasan." }, { status: 500 });
  }
}
