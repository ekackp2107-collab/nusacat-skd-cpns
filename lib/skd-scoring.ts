import { SKD_RULES, type CategoryKey, type OptionKey } from "./constants";

export interface ScorableQuestion {
  id: string;
  kat: CategoryKey;
  sub: string;
  correctKey: string | null;
  scoreA: number | null;
  scoreB: number | null;
  scoreC: number | null;
  scoreD: number | null;
  scoreE: number | null;
}

export interface ScorableAnswer {
  questionId: string;
  selectedOption: string | null;
}

export interface SubMateriStat {
  kat: CategoryKey;
  sub: string;
  total: number;
  answered: number;
  pointsEarned: number;
  maxPoints: number;
  accuracyPercent: number;
}

export interface AttemptScoreResult {
  scoreTwk: number;
  scoreTiu: number;
  scoreTkp: number;
  scoreTotal: number;
  pgTwk: number;
  pgTiu: number;
  pgTkp: number;
  passedTwk: boolean;
  passedTiu: boolean;
  passedTkp: boolean;
  isPassedPg: boolean;
  pointsByQuestionId: Record<string, number>;
  subMateriStats: SubMateriStat[];
}

export function getQuestionPoints(
  question: ScorableQuestion,
  selectedOption: string | null | undefined
): number {
  if (!selectedOption) return 0;
  const opt = selectedOption.toUpperCase() as OptionKey;

  if (question.kat === "TKP") {
    const scoreMap: Record<OptionKey, number | null> = {
      A: question.scoreA,
      B: question.scoreB,
      C: question.scoreC,
      D: question.scoreD,
      E: question.scoreE,
    };
    const pts = scoreMap[opt];
    return typeof pts === "number" && pts >= 1 && pts <= 5 ? pts : 0;
  }

  return question.correctKey && question.correctKey.toUpperCase() === opt ? 5 : 0;
}

export function getBestTkpOption(question: ScorableQuestion): OptionKey | null {
  if (question.kat !== "TKP") return null;
  const entries: Array<[OptionKey, number]> = [
    ["A", question.scoreA ?? 0],
    ["B", question.scoreB ?? 0],
    ["C", question.scoreC ?? 0],
    ["D", question.scoreD ?? 0],
    ["E", question.scoreE ?? 0],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][1] > 0 ? entries[0][0] : null;
}

export function isValidTkpScorePermutation(scores: {
  A: number;
  B: number;
  C: number;
  D: number;
  E: number;
}): boolean {
  const vals = [scores.A, scores.B, scores.C, scores.D, scores.E];
  const sorted = [...vals].sort((a, b) => a - b);
  return (
    sorted.length === 5 &&
    sorted[0] === 1 &&
    sorted[1] === 2 &&
    sorted[2] === 3 &&
    sorted[3] === 4 &&
    sorted[4] === 5
  );
}

/**
 * Official CAT BKN Server-Side Scoring Engine (KepmenPANRB No. 674 Tahun 2026)
 */
export function evaluateAttemptScore(
  questions: ScorableQuestion[],
  answers: ScorableAnswer[],
  totalQuestions: number = 110
): AttemptScoreResult {
  const isSprint = totalQuestions <= 60;
  const pg = isSprint
    ? SKD_RULES.SPRINT_DUET.PASSING_GRADE
    : SKD_RULES.STANDARD.PASSING_GRADE;

  const answerMap = new Map<string, string | null>();
  for (const a of answers) {
    answerMap.set(a.questionId, a.selectedOption);
  }

  let scoreTwk = 0;
  let scoreTiu = 0;
  let scoreTkp = 0;
  const pointsByQuestionId: Record<string, number> = {};

  const subMap = new Map<
    string,
    { kat: CategoryKey; sub: string; total: number; answered: number; pointsEarned: number; maxPoints: number }
  >();

  for (const q of questions) {
    const selected = answerMap.get(q.id) ?? null;
    const pts = getQuestionPoints(q, selected);
    pointsByQuestionId[q.id] = pts;

    if (q.kat === "TWK") scoreTwk += pts;
    else if (q.kat === "TIU") scoreTiu += pts;
    else scoreTkp += pts;

    const key = `${q.kat}::${q.sub}`;
    const current = subMap.get(key) ?? {
      kat: q.kat,
      sub: q.sub,
      total: 0,
      answered: 0,
      pointsEarned: 0,
      maxPoints: 0,
    };
    current.total += 1;
    if (selected) current.answered += 1;
    current.pointsEarned += pts;
    current.maxPoints += 5;
    subMap.set(key, current);
  }

  const scoreTotal = scoreTwk + scoreTiu + scoreTkp;
  const passedTwk = scoreTwk >= pg.TWK;
  const passedTiu = scoreTiu >= pg.TIU;
  const passedTkp = scoreTkp >= pg.TKP;
  const isPassedPg = passedTwk && passedTiu && passedTkp;

  const subMateriStats: SubMateriStat[] = Array.from(subMap.values())
    .map((s) => ({
      ...s,
      accuracyPercent: s.maxPoints > 0 ? Math.round((s.pointsEarned / s.maxPoints) * 100) : 0,
    }))
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);

  return {
    scoreTwk,
    scoreTiu,
    scoreTkp,
    scoreTotal,
    pgTwk: pg.TWK,
    pgTiu: pg.TIU,
    pgTkp: pg.TKP,
    passedTwk,
    passedTiu,
    passedTkp,
    isPassedPg,
    pointsByQuestionId,
    subMateriStats,
  };
}

export interface DuetRankingEntry {
  userId: string;
  status: "IN_PROGRESS" | "SUBMITTED" | "WAITING";
  isPassedPg: boolean;
  scoreTotal: number;
  scoreTkp: number;
  scoreTiu: number;
  scoreTwk: number;
  durationUsedSec: number;
}

/**
 * Official CPNS Tie-Breaker & Duet Room Ranking Comparator:
 * 1. Submitted before In-Progress
 * 2. Lulus Passing Grade (PG) prioritized
 * 3. Highest Total Score
 * 4. TKP -> TIU -> TWK
 * 5. Fastest completion duration
 */
export function compareDuetRank(a: DuetRankingEntry, b: DuetRankingEntry): number {
  const statusRank = (s: DuetRankingEntry["status"]) => (s === "SUBMITTED" ? 0 : s === "IN_PROGRESS" ? 1 : 2);
  if (statusRank(a.status) !== statusRank(b.status)) {
    return statusRank(a.status) - statusRank(b.status);
  }
  if (a.isPassedPg !== b.isPassedPg) return a.isPassedPg ? -1 : 1;
  if (a.scoreTotal !== b.scoreTotal) return b.scoreTotal - a.scoreTotal;
  if (a.scoreTkp !== b.scoreTkp) return b.scoreTkp - a.scoreTkp;
  if (a.scoreTiu !== b.scoreTiu) return b.scoreTiu - a.scoreTiu;
  if (a.scoreTwk !== b.scoreTwk) return b.scoreTwk - a.scoreTwk;
  return a.durationUsedSec - b.durationUsedSec;
}
