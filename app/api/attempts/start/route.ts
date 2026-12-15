import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import {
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
        { error: parsed.error.issues[0]?.message || "Parameter mulai tryout tidak valid." },
        { status: 400 }
      );
    }

    const { mode, packageCode, antiCheatEnabled, maxViolations } = parsed.data;

    let questionIds: string[] = [];
    let packageId: string | null = null;
    let durationSeconds: number = SKD_RULES.STANDARD.DURATION_SECONDS;

    if (mode === "TRYOUT_PAKET") {
      if (!packageCode) {
        return NextResponse.json(
          { error: "Kode paket wajib dipilih untuk mode Tryout Paket." },
          { status: 400 }
        );
      }
      const resolved = await resolvePackageQuestionOrder(packageCode);
      questionIds = resolved.questionIds;
      packageId = resolved.packageId;
      durationSeconds = resolved.durationSeconds;
    } else {
      questionIds = await generateSmartRandomQuestionOrder({
        userId: user.id,
        totalQuestions: 110,
      });
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + durationSeconds * 1000);

    const attempt = await prisma.attempt.create({
      data: {
        userId: user.id,
        mode,
        packageId,
        status: "IN_PROGRESS",
        questionOrder: questionIds,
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
    const msg = error instanceof Error ? error.message : "Gagal memulai sesi tryout.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
