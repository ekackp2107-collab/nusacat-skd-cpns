import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { questionUpsertSchema } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const question = await prisma.question.findUnique({ where: { id } });
  if (!question) {
    return NextResponse.json({ error: "Soal tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ question });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();

    // Quick toggle active only
    if (Object.keys(body).length === 1 && typeof body.isActive === "boolean") {
      const updated = await prisma.question.update({
        where: { id },
        data: { isActive: body.isActive },
      });
      return NextResponse.json({ question: updated });
    }

    const parsed = questionUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data soal tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const conflict = await prisma.question.findFirst({
      where: { externalId: d.externalId, NOT: { id } },
      select: { id: true },
    });
    if (conflict) {
      return NextResponse.json(
        { error: `External ID "${d.externalId}" sudah digunakan oleh soal lain.` },
        { status: 409 }
      );
    }

    const isTkp = d.kat === "TKP";
    const updated = await prisma.question.update({
      where: { id },
      data: {
        externalId: d.externalId,
        paketCode: d.paketCode || null,
        kat: d.kat,
        sub: d.sub,
        q: d.q,
        pre: d.pre || null,
        imageUrl: d.imageUrl || null,
        optionA: d.optionA,
        optionB: d.optionB,
        optionC: d.optionC,
        optionD: d.optionD,
        optionE: d.optionE,
        correctKey: isTkp ? null : (d.correctKey ?? null),
        scoreA: isTkp ? (d.scoreA ?? null) : null,
        scoreB: isTkp ? (d.scoreB ?? null) : null,
        scoreC: isTkp ? (d.scoreC ?? null) : null,
        scoreD: isTkp ? (d.scoreD ?? null) : null,
        scoreE: isTkp ? (d.scoreE ?? null) : null,
        explanation: d.explanation,
        isActive: d.isActive ?? true,
      },
    });

    return NextResponse.json({ question: updated });
  } catch (error) {
    console.error("Admin update question error:", error);
    return NextResponse.json({ error: "Gagal memperbarui soal." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  try {
    await prisma.question.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Admin delete question error:", error);
    return NextResponse.json({ error: "Gagal menghapus soal." }, { status: 500 });
  }
}
