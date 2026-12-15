import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { finalizeAttempt } from "@/lib/attempt-service";

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const [rooms, recentViolations] = await Promise.all([
    prisma.duetRoom.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      include: {
        host: { select: { name: true, email: true } },
        participants: {
          include: {
            user: { select: { name: true, email: true } },
            attempt: {
              select: {
                status: true,
                scoreTotal: true,
                isPassedPg: true,
                violationCount: true,
                integrityStatus: true,
              },
            },
          },
        },
      },
    }),
    prisma.attemptViolation.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        user: { select: { name: true, email: true } },
        attempt: {
          select: {
            id: true,
            mode: true,
            status: true,
            violationCount: true,
            integrityStatus: true,
            duetRoom: { select: { code: true } },
          },
        },
      },
    }),
  ]);

  return NextResponse.json({ rooms, recentViolations });
}

export async function PATCH(request: NextRequest) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { roomId } = body as { roomId?: string };
    if (!roomId) {
      return NextResponse.json({ error: "roomId wajib diisi." }, { status: 400 });
    }

    const inProgress = await prisma.attempt.findMany({
      where: { duetRoomId: roomId, status: "IN_PROGRESS" },
      select: { id: true },
    });

    for (const a of inProgress) {
      await finalizeAttempt(a.id, "ADMIN_CLOSED");
    }

    const updated = await prisma.duetRoom.update({
      where: { id: roomId },
      data: {
        status: "FINISHED",
        finishedAt: new Date(),
      },
    });

    return NextResponse.json({ room: updated });
  } catch (error) {
    console.error("Admin close duet room error:", error);
    return NextResponse.json({ error: "Gagal menutup room duet." }, { status: 500 });
  }
}
