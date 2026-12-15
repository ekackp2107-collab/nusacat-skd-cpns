import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { compareDuetRank } from "@/lib/skd-scoring";
import { syncAttemptExpiration } from "@/lib/attempt-service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { code } = await context.params;
  const normalizedCode = code.toUpperCase();

  let room = await prisma.duetRoom.findUnique({
    where: { code: normalizedCode },
    include: {
      host: { select: { id: true, name: true } },
      participants: {
        orderBy: { joinedAt: "asc" },
        include: {
          user: { select: { id: true, name: true, targetInstansi: true } },
          attempt: {
            select: {
              id: true,
              status: true,
              startedAt: true,
              expiresAt: true,
              submittedAt: true,
              durationUsedSec: true,
              scoreTwk: true,
              scoreTiu: true,
              scoreTkp: true,
              scoreTotal: true,
              isPassedPg: true,
              violationCount: true,
              integrityStatus: true,
              autoSubmitReason: true,
            },
          },
        },
      },
    },
  });

  if (!room) {
    return NextResponse.json({ error: "Room duet tidak ditemukan." }, { status: 404 });
  }

  // Auto-sync any expired attempts in an active room
  if (room.status === "IN_PROGRESS") {
    const expiredAttempts = room.participants
      .map((p) => p.attempt)
      .filter((a) => a && a.status === "IN_PROGRESS" && Date.now() >= a.expiresAt.getTime());

    if (expiredAttempts.length > 0) {
      for (const a of expiredAttempts) {
        if (a) await syncAttemptExpiration(a.id);
      }
      room = await prisma.duetRoom.findUnique({
        where: { code: normalizedCode },
        include: {
          host: { select: { id: true, name: true } },
          participants: {
            orderBy: { joinedAt: "asc" },
            include: {
              user: { select: { id: true, name: true, targetInstansi: true } },
              attempt: {
                select: {
                  id: true,
                  status: true,
                  startedAt: true,
                  expiresAt: true,
                  submittedAt: true,
                  durationUsedSec: true,
                  scoreTwk: true,
                  scoreTiu: true,
                  scoreTkp: true,
                  scoreTotal: true,
                  isPassedPg: true,
                  violationCount: true,
                  integrityStatus: true,
                  autoSubmitReason: true,
                },
              },
            },
          },
        },
      });
      if (!room) {
        return NextResponse.json({ error: "Room duet tidak ditemukan." }, { status: 404 });
      }
    }
  }

  const myParticipant = room.participants.find((p) => p.userId === user.id);
  const myAttemptSubmitted = myParticipant?.attempt?.status === "SUBMITTED";
  const revealScores = room.status === "FINISHED" || myAttemptSubmitted || user.role === "ADMIN";

  const participantsData = room.participants.map((p) => {
    const att = p.attempt;
    const isSubmitted = att?.status === "SUBMITTED";
    return {
      userId: p.user.id,
      name: p.user.name,
      targetInstansi: p.user.targetInstansi,
      isHost: p.user.id === room!.hostId,
      isMe: p.user.id === user.id,
      isReady: p.isReady,
      answeredCount: p.answeredCount,
      violationCount: att?.violationCount ?? p.violationCount,
      integrityStatus: att?.integrityStatus ?? "CLEAN",
      attemptId: p.user.id === user.id || user.role === "ADMIN" ? p.attemptId : null,
      attemptStatus: att?.status ?? "WAITING",
      // Anti-cheat: hide scores while current user is still IN_PROGRESS
      scores:
        revealScores && isSubmitted && att
          ? {
              twk: att.scoreTwk,
              tiu: att.scoreTiu,
              tkp: att.scoreTkp,
              total: att.scoreTotal,
              isPassedPg: att.isPassedPg,
              durationUsedSec: att.durationUsedSec,
              autoSubmitReason: att.autoSubmitReason,
            }
          : null,
    };
  });

  // Sort leaderboard when finished or viewing results
  const rankedParticipants = [...participantsData].sort((a, b) =>
    compareDuetRank(
      {
        userId: a.userId,
        status: a.attemptStatus as "IN_PROGRESS" | "SUBMITTED" | "WAITING",
        isPassedPg: a.scores?.isPassedPg ?? false,
        scoreTotal: a.scores?.total ?? 0,
        scoreTkp: a.scores?.tkp ?? 0,
        scoreTiu: a.scores?.tiu ?? 0,
        scoreTwk: a.scores?.twk ?? 0,
        durationUsedSec: a.scores?.durationUsedSec ?? 999999,
      },
      {
        userId: b.userId,
        status: b.attemptStatus as "IN_PROGRESS" | "SUBMITTED" | "WAITING",
        isPassedPg: b.scores?.isPassedPg ?? false,
        scoreTotal: b.scores?.total ?? 0,
        scoreTkp: b.scores?.tkp ?? 0,
        scoreTiu: b.scores?.tiu ?? 0,
        scoreTwk: b.scores?.twk ?? 0,
        durationUsedSec: b.scores?.durationUsedSec ?? 999999,
      }
    )
  );

  return NextResponse.json(
    {
      serverNow: new Date().toISOString(),
      room: {
        id: room.id,
        code: room.code,
        title: room.title,
        status: room.status,
        randomMode: room.randomMode,
        totalQuestions: room.totalQuestions,
        durationSeconds: room.durationSeconds,
        maxParticipants: room.maxParticipants,
        antiCheatStrict: room.antiCheatStrict,
        hostId: room.hostId,
        hostName: room.host.name,
        startedAt: room.startedAt,
        finishedAt: room.finishedAt,
        isHost: room.hostId === user.id,
        isMember: Boolean(myParticipant),
        myAttemptId: myParticipant?.attemptId ?? null,
        myAttemptStatus: myParticipant?.attempt?.status ?? null,
      },
      participants: participantsData,
      leaderboard: rankedParticipants,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
