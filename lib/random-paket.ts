import crypto from "node:crypto";
import { prisma } from "./prisma";
import { OPTION_KEYS, SKD_RULES, type OptionKey } from "./constants";

export function cryptoShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function generateOptionOrderMap(questionIds: string[]): Record<string, OptionKey[]> {
  const map: Record<string, OptionKey[]> = {};
  for (const id of questionIds) {
    map[id] = cryptoShuffle([...OPTION_KEYS]);
  }
  return map;
}

/**
 * Generates a truly random proportional question set from the entire 1,100+ pool
 * strictly enforcing exact quotas: 30 TWK + 35 TIU + 45 TKP (110) or Sprint 15/18/22 (55).
 * - Excludes immediately previous / reset attempt questions first so consecutive runs never repeat
 * - Prioritizes questions the user has never answered
 * - When mixAllCategories is true (default), shuffles all 110 questions into completely mixed order
 */
export async function generateSmartRandomQuestionOrder(options: {
  userId?: string;
  totalQuestions?: 110 | 55;
  excludeQuestionIds?: Set<string>;
  mixAllCategories?: boolean;
}): Promise<string[]> {
  const totalQuestions = options.totalQuestions ?? 110;
  const mixAllCategories = options.mixAllCategories ?? true;
  const quota =
    totalQuestions === 55
      ? SKD_RULES.SPRINT_DUET.QUOTA
      : SKD_RULES.STANDARD.QUOTA;

  const excludedIds = new Set<string>(options.excludeQuestionIds ?? []);
  const seenIds = new Set<string>();

  if (options.userId) {
    const previousAnswers = await prisma.attemptAnswer.findMany({
      where: {
        attempt: { userId: options.userId },
      },
      select: { questionId: true },
      distinct: ["questionId"],
    });
    for (const row of previousAnswers) {
      seenIds.add(row.questionId);
    }
  }

  const pickByCategory = async (kat: "TWK" | "TIU" | "TKP", needed: number): Promise<string[]> => {
    const allActive = await prisma.question.findMany({
      where: { kat, isActive: true },
      select: { id: true },
    });

    if (allActive.length < needed) {
      throw new Error(
        `Bank soal ${kat} aktif (${allActive.length}) tidak mencukupi kuota minimal ${needed} soal.`
      );
    }

    // Tier 1: Never seen AND not in excluded (just-reset/previous) set
    const freshUnseen = cryptoShuffle(
      allActive.filter((q) => !excludedIds.has(q.id) && !seenIds.has(q.id)).map((q) => q.id)
    );
    // Tier 2: Seen long ago, NOT in excluded set
    const otherNotExcluded = cryptoShuffle(
      allActive.filter((q) => !excludedIds.has(q.id) && seenIds.has(q.id)).map((q) => q.id)
    );
    // Tier 3: Fallback only if pool is smaller than needed + excluded
    const fallbackExcluded = cryptoShuffle(
      allActive.filter((q) => excludedIds.has(q.id)).map((q) => q.id)
    );

    return [...freshUnseen, ...otherNotExcluded, ...fallbackExcluded].slice(0, needed);
  };

  const [twkIds, tiuIds, tkpIds] = await Promise.all([
    pickByCategory("TWK", quota.TWK),
    pickByCategory("TIU", quota.TIU),
    pickByCategory("TKP", quota.TKP),
  ]);

  const combined = [...twkIds, ...tiuIds, ...tkpIds];
  return mixAllCategories ? cryptoShuffle(combined) : combined;
}

/**
 * Resolves 110 questions for a TryoutPackage, always shuffled randomly in order.
 * If the user already attempted this package before, draws a brand-new random 110 set
 * from all 1,100+ questions excluding their last attempt so it never feels repetitive.
 */
export async function resolvePackageQuestionOrder(
  packageCode: string,
  userId?: string
): Promise<{
  packageId: string;
  durationSeconds: number;
  questionIds: string[];
}> {
  const pkg = await prisma.tryoutPackage.findUnique({
    where: { code: packageCode },
  });

  if (!pkg || !pkg.isActive) {
    throw new Error("Paket tryout tidak ditemukan atau nonaktif.");
  }

  // If user is repeating this package, pull a fresh random 110 set from the entire 1,100+ bank
  if (userId) {
    const previousPkgAttempt = await prisma.attempt.findFirst({
      where: { userId, packageId: pkg.id },
      orderBy: { createdAt: "desc" },
      select: { questionOrder: true },
    });
    if (previousPkgAttempt) {
      const prevIds = Array.isArray(previousPkgAttempt.questionOrder)
        ? (previousPkgAttempt.questionOrder as string[])
        : [];
      const freshRandom = await generateSmartRandomQuestionOrder({
        userId,
        totalQuestions: 110,
        excludeQuestionIds: new Set(prevIds),
        mixAllCategories: true,
      });
      return {
        packageId: pkg.id,
        durationSeconds: pkg.durationSeconds,
        questionIds: freshRandom,
      };
    }
  }

  if (Array.isArray(pkg.questionIds) && pkg.questionIds.length > 0) {
    const ids = pkg.questionIds.filter((x): x is string => typeof x === "string");
    const activeQuestions = await prisma.question.findMany({
      where: { id: { in: ids }, isActive: true },
      select: { id: true },
    });
    return {
      packageId: pkg.id,
      durationSeconds: pkg.durationSeconds,
      questionIds: cryptoShuffle(activeQuestions.map((q) => q.id)),
    };
  }

  const questions = await prisma.question.findMany({
    where: { paketCode: packageCode, isActive: true },
    select: { id: true, kat: true },
  });

  const twk = cryptoShuffle(questions.filter((q) => q.kat === "TWK").map((q) => q.id));
  const tiu = cryptoShuffle(questions.filter((q) => q.kat === "TIU").map((q) => q.id));
  const tkp = cryptoShuffle(questions.filter((q) => q.kat === "TKP").map((q) => q.id));

  if (twk.length < 30 || tiu.length < 35 || tkp.length < 45) {
    throw new Error(
      `Komposisi ${pkg.title} belum lengkap (TWK=${twk.length}/30, TIU=${tiu.length}/35, TKP=${tkp.length}/45).`
    );
  }

  return {
    packageId: pkg.id,
    durationSeconds: pkg.durationSeconds,
    questionIds: cryptoShuffle([
      ...twk.slice(0, 30),
      ...tiu.slice(0, 35),
      ...tkp.slice(0, 45),
    ]),
  };
}

const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function generateUniqueRoomCode(): Promise<string> {
  for (let attempt = 0; attempt < 15; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += ROOM_CODE_ALPHABET[crypto.randomInt(0, ROOM_CODE_ALPHABET.length)];
    }
    const exists = await prisma.duetRoom.findUnique({ where: { code }, select: { id: true } });
    if (!exists) return code;
  }
  throw new Error("Gagal membuat kode room unik.");
}
