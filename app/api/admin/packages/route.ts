import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { generateSmartRandomQuestionOrder } from "@/lib/random-paket";

const createPkgSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9-]+$/, "Kode paket hanya boleh huruf kecil, angka, dan tanda hubung"),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(400).optional(),
  durationSeconds: z.coerce.number().int().min(600).max(10800).default(6000),
  autoGenerate: z.boolean().default(true),
});

export async function GET() {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const [packages, grouped] = await Promise.all([
    prisma.tryoutPackage.findMany({
      orderBy: { code: "asc" },
      include: {
        _count: { select: { attempts: true } },
      },
    }),
    prisma.question.groupBy({
      by: ["paketCode", "kat"],
      where: { isActive: true, paketCode: { not: null } },
      _count: { _all: true },
    }),
  ]);

  const countsByCode = new Map<string, { TWK: number; TIU: number; TKP: number }>();
  for (const row of grouped) {
    if (!row.paketCode) continue;
    const cur = countsByCode.get(row.paketCode) ?? { TWK: 0, TIU: 0, TKP: 0 };
    cur[row.kat] = row._count._all;
    countsByCode.set(row.paketCode, cur);
  }

  // Also resolve counts for packages with explicit questionIds
  const enriched = await Promise.all(
    packages.map(async (pkg) => {
      let counts = countsByCode.get(pkg.code) ?? { TWK: 0, TIU: 0, TKP: 0 };
      if (Array.isArray(pkg.questionIds) && pkg.questionIds.length > 0) {
        const ids = pkg.questionIds.filter((x): x is string => typeof x === "string");
        const qs = await prisma.question.groupBy({
          by: ["kat"],
          where: { id: { in: ids }, isActive: true },
          _count: { _all: true },
        });
        counts = { TWK: 0, TIU: 0, TKP: 0 };
        for (const r of qs) counts[r.kat] = r._count._all;
      }
      const total = counts.TWK + counts.TIU + counts.TKP;
      const isValidComposition =
        counts.TWK >= 30 && counts.TIU >= 35 && counts.TKP >= 45;

      return {
        id: pkg.id,
        code: pkg.code,
        title: pkg.title,
        description: pkg.description,
        durationSeconds: pkg.durationSeconds,
        isActive: pkg.isActive,
        attemptCount: pkg._count.attempts,
        composition: counts,
        totalQuestions: total,
        isValidComposition,
        isCustomGenerated: Array.isArray(pkg.questionIds) && pkg.questionIds.length > 0,
        createdAt: pkg.createdAt,
      };
    })
  );

  return NextResponse.json({ packages: enriched });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = createPkgSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data paket tidak valid." },
        { status: 400 }
      );
    }

    const exists = await prisma.tryoutPackage.findUnique({
      where: { code: parsed.data.code },
      select: { id: true },
    });
    if (exists) {
      return NextResponse.json(
        { error: `Kode paket "${parsed.data.code}" sudah terdaftar.` },
        { status: 409 }
      );
    }

    let questionIds: string[] | undefined;
    if (parsed.data.autoGenerate) {
      questionIds = await generateSmartRandomQuestionOrder({ totalQuestions: 110 });
    }

    const created = await prisma.tryoutPackage.create({
      data: {
        code: parsed.data.code,
        title: parsed.data.title,
        description: parsed.data.description || null,
        durationSeconds: parsed.data.durationSeconds,
        questionIds: questionIds ?? undefined,
        isActive: true,
      },
    });

    return NextResponse.json({ package: created }, { status: 201 });
  } catch (error) {
    console.error("Create package error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal membuat paket tryout." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { id, isActive, title, description, regenerate } = body as {
      id?: string;
      isActive?: boolean;
      title?: string;
      description?: string;
      regenerate?: boolean;
    };

    if (!id) {
      return NextResponse.json({ error: "ID paket wajib diisi." }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (typeof isActive === "boolean") data.isActive = isActive;
    if (typeof title === "string" && title.trim()) data.title = title.trim();
    if (typeof description === "string") data.description = description.trim();
    if (regenerate) {
      data.questionIds = await generateSmartRandomQuestionOrder({ totalQuestions: 110 });
    }

    const updated = await prisma.tryoutPackage.update({
      where: { id },
      data,
    });

    return NextResponse.json({ package: updated });
  } catch (error) {
    console.error("Update package error:", error);
    return NextResponse.json({ error: "Gagal memperbarui paket." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID diperlukan." }, { status: 400 });

  await prisma.tryoutPackage.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
