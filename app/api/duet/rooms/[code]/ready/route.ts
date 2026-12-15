import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { code } = await context.params;
  const normalizedCode = code.toUpperCase();

  const room = await prisma.duetRoom.findUnique({
    where: { code: normalizedCode },
    include: { participants: true },
  });

  if (!room) {
    return NextResponse.json({ error: "Room tidak ditemukan." }, { status: 404 });
  }
  if (room.status !== "WAITING") {
    return NextResponse.json({ error: "Room sudah dimulai." }, { status: 409 });
  }

  let action: "toggle" | "leave" = "toggle";
  try {
    const body = await request.json();
    if (body?.action === "leave") action = "leave";
  } catch {
    // default toggle
  }

  const me = room.participants.find((p) => p.userId === user.id);
  if (!me) {
    return NextResponse.json({ error: "Anda bukan peserta room ini." }, { status: 403 });
  }

  if (action === "leave") {
    if (room.hostId === user.id) {
      await prisma.duetRoom.delete({ where: { id: room.id } });
      return NextResponse.json({ left: true, roomClosed: true });
    }
    await prisma.duetParticipant.delete({ where: { id: me.id } });
    return NextResponse.json({ left: true, roomClosed: false });
  }

  const updated = await prisma.duetParticipant.update({
    where: { id: me.id },
    data: { isReady: !me.isReady },
  });

  return NextResponse.json({ isReady: updated.isReady });
}
