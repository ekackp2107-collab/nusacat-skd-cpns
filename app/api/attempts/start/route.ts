import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import {
  generateOptionOrderMap,
  generateSmartRandomQuestionOrder,
  resolvePackageQuestionOrder,
} from "@/lib/random-paket";
import { SKD_RULES } from "@/lib/constants";

const startAttemptSchema = z.object({
  mode: z.enum(["TRYOUT_PAKET", "TRYOUT_ACAK"]),
  packageCode: z.string().optional(),
  antiCheatEnabled: z.boolean().optional().default(true),
  maxViolations: z.number().int().min(3).max(10).optional().default(5),
});

export async function POST(request: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = startAttemptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Parameter tryout tidak valid." },
        { status: 400 }
      );
    }

    const { mode, packageCode, antiCheatEnabled, maxViolations } = parsed.data;

    let questionIds: string[] = [];
    let packageId: string | null = null;
    let durationSeconds: number = SKD_RULES.STANDARD.DURATION_SECONDS;

    // Exclude the user's most recent attempt questions so back-to-back runs never repeat
    const latestAttempt = await prisma.attempt.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { questionOrder: true },
    });
    const lastIds = new Set<string>(
      Array.isArray(latestAttempt?.questionOrder)
        ? (latestAttempt.questionOrder as string[])
        : []
    );

    if (mode === "TRYOUT_PAKET") {
      if (!packageCode) {
        return NextResponse.json(
          { error: "Kode paket wajib dipilih." },
          { status: 400 }
        );
      }
      const resolved = await resolvePackageQuestionOrder(packageCode, user.id);
      questionIds = resolved.questionIds;
      packageId = resolved.packageId;
      durationSeconds = resolved.durationSeconds;
    } else {
      questionIds = await generateSmartRandomQuestionOrder({
        userId: user.id,
        totalQuestions: 110,
        excludeQuestionIds: lastIds,
        mixAllCategories: true,
      });
    }

    const optionOrderMap = generateOptionOrderMap(questionIds);
    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + durationSeconds * 1000);

    const attempt = await prisma.attempt.create({
      data: {
        userId: user.id,
        mode,
        packageId,
        status: "IN_PROGRESS",
        questionOrder: questionIds,
        optionOrderMap,
        totalQuestions: questionIds.length,
        durationSeconds,
        startedAt,
        expiresAt,
        antiCheatEnabled,
        maxViolations,
        integrityStatus: "CLEAN",
      },
      select: {
        id: true,
        startedAt: true,
        expiresAt: true,
        totalQuestions: true,
        durationSeconds: true,
      },
    });

    return NextResponse.json({ attempt }, { status: 201 });
  } catch (error) {
    console.error("Start attempt error:", error);
    const msg = error instanceof Error ? error.message : "Gagal memulai tryout.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
