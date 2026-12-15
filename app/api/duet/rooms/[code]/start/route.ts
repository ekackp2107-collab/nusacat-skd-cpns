import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import {
  cryptoShuffle,
  generateOptionOrderMap,
  generateSmartRandomQuestionOrder,
} from "@/lib/random-paket";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { code } = await context.params;
  const normalizedCode = code.toUpperCase();

  try {
    const room = await prisma.duetRoom.findUnique({
      where: { code: normalizedCode },
      include: { participants: true },
    });

    if (!room) {
      return NextResponse.json({ error: "Room duet tidak ditemukan." }, { status: 404 });
    }
    if (room.hostId !== user.id) {
      return NextResponse.json(
        { error: "Hanya Host room yang dapat memulai ujian duet." },
        { status: 403 }
      );
    }
    if (room.status !== "WAITING") {
      return NextResponse.json({ error: "Room sudah berjalan atau selesai." }, { status: 409 });
    }

    if (room.participants.length < 2) {
      return NextResponse.json(
        { error: "Minimal 2 peserta diperlukan untuk memulai Duet Room." },
        { status: 400 }
      );
    }

    const readyCount = room.participants.filter((p) => p.isReady).length;
    if (readyCount < 2) {
      return NextResponse.json(
        { error: "Minimal 2 peserta harus berstatus Siap sebelum mulai." },
        { status: 400 }
      );
    }

    const totalQ: 110 | 55 = room.totalQuestions === 55 ? 55 : 110;
    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + room.durationSeconds * 1000);

    // Pre-generate question sets according to randomMode
    let sharedBaseSet: string[] | null = null;
    if (room.randomMode === "SAME_SET_SHUFFLED") {
      sharedBaseSet = await generateSmartRandomQuestionOrder({
        totalQuestions: totalQ,
      });
    }

    const participantQuestionSets = new Map<
      string,
      { questionOrder: string[]; optionOrderMap: Record<string, string[]> | null }
    >();

    for (const participant of room.participants) {
      if (room.randomMode === "SAME_SET_SHUFFLED" && sharedBaseSet) {
        // Keep section boundaries TWK -> TIU -> TKP while shuffling within each subtest + shuffling A-E options!
        const twkEnd = totalQ === 55 ? 15 : 30;
        const tiuEnd = totalQ === 55 ? 33 : 65;
        const twkShuffled = cryptoShuffle(sharedBaseSet.slice(0, twkEnd));
        const tiuShuffled = cryptoShuffle(sharedBaseSet.slice(twkEnd, tiuEnd));
        const tkpShuffled = cryptoShuffle(sharedBaseSet.slice(tiuEnd));
        const ordered = [...twkShuffled, ...tiuShuffled, ...tkpShuffled];
        participantQuestionSets.set(participant.id, {
          questionOrder: ordered,
          optionOrderMap: generateOptionOrderMap(ordered),
        });
      } else {
        // DIFFERENT_RANDOM_PER_USER: independent 30 TWK + 35 TIU + 45 TKP per participant!
        const uniqueOrder = await generateSmartRandomQuestionOrder({
          userId: participant.userId,
          totalQuestions: totalQ,
        });
        participantQuestionSets.set(participant.id, {
          questionOrder: uniqueOrder,
          optionOrderMap: null,
        });
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.duetRoom.update({
        where: { id: room.id },
        data: {
          status: "IN_PROGRESS",
          startedAt,
          sharedQuestionOrder: sharedBaseSet ?? undefined,
        },
      });

      for (const participant of room.participants) {
        const assigned = participantQuestionSets.get(participant.id)!;
        const attempt = await tx.attempt.create({
          data: {
            userId: participant.userId,
            mode: "DUET",
            duetRoomId: room.id,
            status: "IN_PROGRESS",
            questionOrder: assigned.questionOrder,
            optionOrderMap: assigned.optionOrderMap ?? undefined,
            totalQuestions: assigned.questionOrder.length,
            durationSeconds: room.durationSeconds,
            startedAt,
            expiresAt,
            antiCheatEnabled: room.antiCheatStrict,
            maxViolations: room.antiCheatStrict ? 5 : 10,
            integrityStatus: "CLEAN",
          },
        });

        await tx.duetParticipant.update({
          where: { id: participant.id },
          data: {
            attemptId: attempt.id,
            answeredCount: 0,
            violationCount: 0,
          },
        });
      }
    });

    const myParticipant = await prisma.duetParticipant.findUnique({
      where: {
        roomId_userId: {
          roomId: room.id,
          userId: user.id,
        },
      },
      select: { attemptId: true },
    });

    return NextResponse.json({
      started: true,
      startedAt: startedAt.toISOString(),
      attemptId: myParticipant?.attemptId ?? null,
    });
  } catch (error) {
    console.error("Start duet room error:", error);
    const msg = error instanceof Error ? error.message : "Gagal memulai ujian duet.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
