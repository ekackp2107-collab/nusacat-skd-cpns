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
 * Generates a proportional random question list strictly enforcing
 * exact quotas: 30 TWK -> 35 TIU -> 45 TKP (total 110) or Sprint 15/18/22 (total 55).
 * Prioritizes questions the user has NOT attempted before.
 */
export async function generateSmartRandomQuestionOrder(options: {
  userId?: string;
  totalQuestions?: 110 | 55;
  excludeQuestionIds?: Set<string>;
}): Promise<string[]> {
  const totalQuestions = options.totalQuestions ?? 110;
  const quota =
    totalQuestions === 55
      ? SKD_RULES.SPRINT_DUET.QUOTA
      : SKD_RULES.STANDARD.QUOTA;

  // Find previously seen question IDs for this user to prioritize fresh ones
  const seenIds = new Set<string>(options.excludeQuestionIds ?? []);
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

    const unseen = cryptoShuffle(allActive.filter((q) => !seenIds.has(q.id)).map((q) => q.id));
    const seen = cryptoShuffle(allActive.filter((q) => seenIds.has(q.id)).map((q) => q.id));

    return [...unseen, ...seen].slice(0, needed);
  };

  const [twkIds, tiuIds, tkpIds] = await Promise.all([
    pickByCategory("TWK", quota.TWK),
    pickByCategory("TIU", quota.TIU),
    pickByCategory("TKP", quota.TKP),
  ]);

  // Official CAT BKN order: TWK (1..30) -> TIU (31..65) -> TKP (66..110)
  return [...twkIds, ...tiuIds, ...tkpIds];
}

/**
 * Resolves ordered 110 question IDs for a curated TryoutPackage (30 TWK -> 35 TIU -> 45 TKP).
 */
export async function resolvePackageQuestionOrder(packageCode: string): Promise<{
  packageId: string;
  durationSeconds: number;
  questionIds: string[];
}> {
  const pkg = await prisma.tryoutPackage.findUnique({
    where: { code: packageCode },
  });

  if (!pkg || !pkg.isActive) {
    throw new Error("Paket tryout tidak ditemukan atau sedang nonaktif.");
  }

  if (Array.isArray(pkg.questionIds) && pkg.questionIds.length > 0) {
    const ids = pkg.questionIds.filter((x): x is string => typeof x === "string");
    const activeQuestions = await prisma.question.findMany({
      where: { id: { in: ids }, isActive: true },
      select: { id: true, kat: true, externalId: true },
    });
    const orderRank = { TWK: 1, TIU: 2, TKP: 3 };
    activeQuestions.sort((a, b) => {
      if (orderRank[a.kat] !== orderRank[b.kat]) return orderRank[a.kat] - orderRank[b.kat];
      return a.externalId.localeCompare(b.externalId, undefined, { numeric: true });
    });
    return {
      packageId: pkg.id,
      durationSeconds: pkg.durationSeconds,
      questionIds: activeQuestions.map((q) => q.id),
    };
  }

  const questions = await prisma.question.findMany({
    where: { paketCode: packageCode, isActive: true },
    select: { id: true, kat: true, externalId: true },
  });

  const twk = questions
    .filter((q) => q.kat === "TWK")
    .sort((a, b) => a.externalId.localeCompare(b.externalId, undefined, { numeric: true }));
  const tiu = questions
    .filter((q) => q.kat === "TIU")
    .sort((a, b) => a.externalId.localeCompare(b.externalId, undefined, { numeric: true }));
  const tkp = questions
    .filter((q) => q.kat === "TKP")
    .sort((a, b) => a.externalId.localeCompare(b.externalId, undefined, { numeric: true }));

  if (twk.length < 30 || tiu.length < 35 || tkp.length < 45) {
    throw new Error(
      `Komposisi ${pkg.title} belum lengkap (TWK=${twk.length}/30, TIU=${tiu.length}/35, TKP=${tkp.length}/45).`
    );
  }

  return {
    packageId: pkg.id,
    durationSeconds: pkg.durationSeconds,
    questionIds: [
      ...twk.slice(0, 30).map((q) => q.id),
      ...tiu.slice(0, 35).map((q) => q.id),
      ...tkp.slice(0, 45).map((q) => q.id),
    ],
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
  throw new Error("Gagal membuat kode room unik. Silakan coba lagi.");
}
