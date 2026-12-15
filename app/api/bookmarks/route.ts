import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";

const bookmarkBodySchema = z.object({
  questionId: z.string().min(1),
  note: z.string().max(500).optional(),
});

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const items = await prisma.questionBookmark.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      question: true,
    },
  });

  return NextResponse.json({
    bookmarks: items.map((b) => ({
      id: b.id,
      note: b.note,
      createdAt: b.createdAt,
      question: {
        id: b.question.id,
        externalId: b.question.externalId,
        kat: b.question.kat,
        sub: b.question.sub,
        q: b.question.q,
        pre: b.question.pre,
        imageUrl: b.question.imageUrl,
        o: {
          A: b.question.optionA,
          B: b.question.optionB,
          C: b.question.optionC,
          D: b.question.optionD,
          E: b.question.optionE,
        },
        k: b.question.correctKey,
        s:
          b.question.kat === "TKP"
            ? {
                A: b.question.scoreA ?? 0,
                B: b.question.scoreB ?? 0,
                C: b.question.scoreC ?? 0,
                D: b.question.scoreD ?? 0,
                E: b.question.scoreE ?? 0,
              }
            : null,
        p: b.question.explanation,
      },
    })),
  });
}

export async function POST(request: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = bookmarkBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Data bookmark tidak valid." }, { status: 400 });
    }

    const existing = await prisma.questionBookmark.findUnique({
      where: {
        userId_questionId: {
          userId: user.id,
          questionId: parsed.data.questionId,
        },
      },
    });

    if (existing && parsed.data.note === undefined) {
      await prisma.questionBookmark.delete({ where: { id: existing.id } });
      return NextResponse.json({ bookmarked: false });
    }

    const saved = await prisma.questionBookmark.upsert({
      where: {
        userId_questionId: {
          userId: user.id,
          questionId: parsed.data.questionId,
        },
      },
      update: { note: parsed.data.note ?? existing?.note ?? null },
      create: {
        userId: user.id,
        questionId: parsed.data.questionId,
        note: parsed.data.note ?? null,
      },
    });

    return NextResponse.json({ bookmarked: true, bookmark: saved });
  } catch (error) {
    console.error("Bookmark toggle error:", error);
    return NextResponse.json({ error: "Gagal menyimpan bookmark." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { searchParams } = new URL(request.url);
  const questionId = searchParams.get("questionId");
  if (!questionId) {
    return NextResponse.json({ error: "questionId diperlukan." }, { status: 400 });
  }

  await prisma.questionBookmark.deleteMany({
    where: { userId: user.id, questionId },
  });

  return NextResponse.json({ bookmarked: false });
}
