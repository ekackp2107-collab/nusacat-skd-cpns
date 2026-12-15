import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { cryptoShuffle } from "@/lib/random-paket";
import { QuestionCategory } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const { searchParams } = new URL(request.url);
    const katParam = searchParams.get("kat")?.toUpperCase();
    const subParam = searchParams.get("sub");
    const limitParam = Number(searchParams.get("limit") || "10");
    const bookmarkedOnly = searchParams.get("bookmarked") === "1";

    const limit = [10, 20, 30, 50].includes(limitParam) ? limitParam : 10;

    const bookmarks = await prisma.questionBookmark.findMany({
      where: { userId: user.id },
      select: { questionId: true, note: true },
    });
    const bookmarkedSet = new Set(bookmarks.map((b) => b.questionId));
    const bookmarkNotes = Object.fromEntries(bookmarks.map((b) => [b.questionId, b.note ?? ""]));

    const where: {
      isActive: boolean;
      kat?: QuestionCategory;
      sub?: string;
      id?: { in: string[] };
    } = { isActive: true };

    if (katParam === "TWK" || katParam === "TIU" || katParam === "TKP") {
      where.kat = katParam;
    }
    if (subParam && subParam !== "ALL") {
      where.sub = subParam;
    }
    if (bookmarkedOnly) {
      where.id = { in: Array.from(bookmarkedSet) };
    }

    const candidates = await prisma.question.findMany({
      where,
      select: {
        id: true,
        externalId: true,
        paketCode: true,
        kat: true,
        sub: true,
        q: true,
        pre: true,
        imageUrl: true,
        optionA: true,
        optionB: true,
        optionC: true,
        optionD: true,
        optionE: true,
        correctKey: true,
        scoreA: true,
        scoreB: true,
        scoreC: true,
        scoreD: true,
        scoreE: true,
        explanation: true,
      },
    });

    const selected = cryptoShuffle(candidates).slice(0, limit);

    return NextResponse.json({
      totalMatched: candidates.length,
      questions: selected.map((item) => ({
        id: item.id,
        externalId: item.externalId,
        paket: item.paketCode,
        kat: item.kat,
        sub: item.sub,
        q: item.q,
        pre: item.pre,
        imageUrl: item.imageUrl,
        o: {
          A: item.optionA,
          B: item.optionB,
          C: item.optionC,
          D: item.optionD,
          E: item.optionE,
        },
        k: item.correctKey,
        s:
          item.kat === "TKP"
            ? {
                A: item.scoreA ?? 0,
                B: item.scoreB ?? 0,
                C: item.scoreC ?? 0,
                D: item.scoreD ?? 0,
                E: item.scoreE ?? 0,
              }
            : null,
        p: item.explanation,
        isBookmarked: bookmarkedSet.has(item.id),
        bookmarkNote: bookmarkNotes[item.id] ?? "",
      })),
    });
  } catch (error) {
    console.error("Latihan GET error:", error);
    return NextResponse.json({ error: "Gagal memuat soal latihan." }, { status: 500 });
  }
}
