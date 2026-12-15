import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { finalizeAttempt } from "@/lib/attempt-service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await context.params;

  try {
    const attempt = await prisma.attempt.findUnique({
      where: { id },
      select: { id: true, userId: true, duetRoom: { select: { code: true } } },
    });

    if (!attempt) {
      return NextResponse.json({ error: "Sesi ujian tidak ditemukan." }, { status: 404 });
    }
    if (attempt.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }

    let reason: "MANUAL" | "TIMEOUT" | "VIOLATION_LIMIT" = "MANUAL";
    try {
      const body = await request.json();
      if (body?.reason === "TIMEOUT" || body?.reason === "VIOLATION_LIMIT") {
        reason = body.reason;
      }
    } catch {
      // default MANUAL
    }

    const result = await finalizeAttempt(attempt.id, reason);

    return NextResponse.json({
      attemptId: result.id,
      status: result.status,
      scoreTwk: result.scoreTwk,
      scoreTiu: result.scoreTiu,
      scoreTkp: result.scoreTkp,
      scoreTotal: result.scoreTotal,
      isPassedPg: result.isPassedPg,
      duetRoomCode: attempt.duetRoom?.code ?? null,
    });
  } catch (error) {
    console.error("Submit attempt error:", error);
    return NextResponse.json({ error: "Gagal menyelesaikan ujian." }, { status: 500 });
  }
}
