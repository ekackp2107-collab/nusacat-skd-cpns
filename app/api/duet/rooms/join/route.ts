import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";

const joinSchema = z.object({
  code: z.string().trim().min(4).max(12).transform((v) => v.toUpperCase()),
});

export async function POST(request: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = joinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Kode room tidak valid." }, { status: 400 });
    }

    const room = await prisma.duetRoom.findUnique({
      where: { code: parsed.data.code },
      include: { participants: true },
    });

    if (!room) {
      return NextResponse.json(
        { error: `Room dengan kode "${parsed.data.code}" tidak ditemukan.` },
        { status: 404 }
      );
    }

    const alreadyJoined = room.participants.some((p) => p.userId === user.id);
    if (alreadyJoined) {
      return NextResponse.json({ code: room.code, status: room.status });
    }

    if (room.status !== "WAITING") {
      return NextResponse.json(
        { error: "Room sudah dimulai atau telah selesai. Tidak dapat bergabung lagi." },
        { status: 409 }
      );
    }

    if (room.participants.length >= room.maxParticipants) {
      return NextResponse.json(
        { error: `Room sudah penuh (maksimal ${room.maxParticipants} peserta).` },
        { status: 409 }
      );
    }

    await prisma.duetParticipant.create({
      data: {
        roomId: room.id,
        userId: user.id,
        isReady: false,
      },
    });

    return NextResponse.json({ code: room.code, status: room.status }, { status: 200 });
  } catch (error) {
    console.error("Join duet room error:", error);
    return NextResponse.json({ error: "Gagal bergabung ke room duet." }, { status: 500 });
  }
}
