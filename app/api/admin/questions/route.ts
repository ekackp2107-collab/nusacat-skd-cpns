import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { questionUpsertSchema } from "@/lib/validation";
import { Prisma, QuestionCategory } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const kat = searchParams.get("kat")?.toUpperCase();
  const sub = searchParams.get("sub")?.trim();
  const paket = searchParams.get("paket")?.trim();
  const status = searchParams.get("status"); // active | draft | all
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSizeRaw = Number(searchParams.get("pageSize") || "20");
  const pageSize = [20, 50].includes(pageSizeRaw) ? pageSizeRaw : 20;

  const where: Prisma.QuestionWhereInput = {};
  if (search) {
    where.OR = [
      { q: { contains: search } },
      { externalId: { contains: search } },
      { sub: { contains: search } },
    ];
  }
  if (kat === "TWK" || kat === "TIU" || kat === "TKP") {
    where.kat = kat as QuestionCategory;
  }
  if (sub && sub !== "ALL") {
    where.sub = sub;
  }
  if (paket && paket !== "ALL") {
    where.paketCode = paket === "NONE" ? null : paket;
  }
  if (status === "active") where.isActive = true;
  if (status === "draft") where.isActive = false;

  const [total, items, distinctSubs, distinctPakets] = await Promise.all([
    prisma.question.count({ where }),
    prisma.question.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { externalId: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.question.findMany({
      distinct: ["sub"],
      select: { sub: true, kat: true },
      orderBy: { sub: "asc" },
    }),
    prisma.tryoutPackage.findMany({
      select: { code: true, title: true },
      orderBy: { code: "asc" },
    }),
  ]);

  return NextResponse.json({
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    items,
    filters: {
      subs: distinctSubs,
      pakets: distinctPakets,
    },
  });
}

export async function POST(request: NextRequest) {
  const { user, errorResponse } = await requireApiAdmin();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = questionUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data soal tidak valid." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const exists = await prisma.question.findUnique({
      where: { externalId: d.externalId },
      select: { id: true },
    });
    if (exists) {
      return NextResponse.json(
        { error: `External ID "${d.externalId}" sudah digunakan oleh soal lain.` },
        { status: 409 }
      );
    }

    const isTkp = d.kat === "TKP";
    const created = await prisma.question.create({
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
        createdById: user.id,
      },
    });

    return NextResponse.json({ question: created }, { status: 201 });
  } catch (error) {
    console.error("Admin create question error:", error);
    return NextResponse.json({ error: "Gagal menambahkan soal." }, { status: 500 });
  }
}
