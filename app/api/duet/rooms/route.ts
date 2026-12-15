import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { createDuetRoomSchema } from "@/lib/validation";
import { generateUniqueRoomCode } from "@/lib/random-paket";
import { SKD_RULES } from "@/lib/constants";

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const rooms = await prisma.duetRoom.findMany({
    where: {
      participants: {
        some: { userId: user.id },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 25,
    include: {
      host: { select: { id: true, name: true } },
      participants: {
        include: {
          user: { select: { id: true, name: true } },
          attempt: {
            select: {
              id: true,
              status: true,
              scoreTotal: true,
              isPassedPg: true,
            },
          },
        },
      },
    },
  });

  return NextResponse.json({
    rooms: rooms.map((r) => {
      const me = r.participants.find((p) => p.userId === user.id);
      return {
        id: r.id,
        code: r.code,
        title: r.title,
        status: r.status,
        randomMode: r.randomMode,
        totalQuestions: r.totalQuestions,
        durationSeconds: r.durationSeconds,
        maxParticipants: r.maxParticipants,
        antiCheatStrict: r.antiCheatStrict,
        hostName: r.host.name,
        isHost: r.hostId === user.id,
        participantCount: r.participants.length,
        myAttemptId: me?.attemptId ?? null,
        myAttemptStatus: me?.attempt?.status ?? null,
        createdAt: r.createdAt,
        startedAt: r.startedAt,
      };
    }),
  });
}

export async function POST(request: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = createDuetRoomSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Konfigurasi room tidak valid." },
        { status: 400 }
      );
    }

    const { title, format, randomMode, maxParticipants, antiCheatStrict } = parsed.data;
    const isSprint = format === "SPRINT_55";
    const totalQuestions = isSprint
      ? SKD_RULES.SPRINT_DUET.TOTAL_QUESTIONS
      : SKD_RULES.STANDARD.TOTAL_QUESTIONS;
    const durationSeconds = isSprint
      ? SKD_RULES.SPRINT_DUET.DURATION_SECONDS
      : SKD_RULES.STANDARD.DURATION_SECONDS;

    const code = await generateUniqueRoomCode();

    const room = await prisma.duetRoom.create({
      data: {
        code,
        title,
        hostId: user.id,
        status: "WAITING",
        randomMode,
        totalQuestions,
        durationSeconds,
        maxParticipants,
        antiCheatStrict,
        participants: {
          create: {
            userId: user.id,
            isReady: true,
          },
        },
      },
      select: {
        id: true,
        code: true,
        title: true,
        status: true,
        randomMode: true,
        totalQuestions: true,
        durationSeconds: true,
        maxParticipants: true,
      },
    });

    return NextResponse.json({ room }, { status: 201 });
  } catch (error) {
    console.error("Create duet room error:", error);
    return NextResponse.json({ error: "Gagal membuat room duet." }, { status: 500 });
  }
}
