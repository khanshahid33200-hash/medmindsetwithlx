export type MtOptionId = 'a' | 'b' | 'c' | 'd';
export type MtQuestionStatus = 'active' | 'bonus' | 'dropped';

export interface ScoringQuestionInput {
  id: string;
  status: MtOptionId | MtQuestionStatus | string;
  correctOption: MtOptionId;
}

export interface StoredResponseEntry {
  o?: MtOptionId | null;
  r?: boolean;
  t?: number;
}

export interface MtScoreResult {
  score: number;
  correct: number;
  wrong: number;
  unattempted: number;
  maxMarks: number;
  accuracy: number;
  percentage: number;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Pure scoring function (PRD Section 6.5).
 * - active: correct -> +marksCorrect, wrong -> -marksNegative, blank -> 0
 * - bonus: every student gets +marksCorrect (answered or not)
 * - dropped: excluded from scoring and maxMarks
 */
export function scoreMtAttempt(
  questions: Array<{ id: string; status: MtQuestionStatus; correctOption: MtOptionId }>,
  responses: Record<string, StoredResponseEntry | undefined>,
  marksCorrect: number,
  marksNegative: number
): MtScoreResult {
  let correct = 0;
  let wrong = 0;
  let unattempted = 0;
  let maxMarks = 0;

  for (const q of questions) {
    if (q.status === 'dropped') {
      continue;
    }

    maxMarks += marksCorrect;

    if (q.status === 'bonus') {
      correct += 1;
      continue;
    }

    const ans = responses[q.id]?.o ?? null;
    if (!ans) {
      unattempted += 1;
    } else if (ans === q.correctOption) {
      correct += 1;
    } else {
      wrong += 1;
    }
  }

  const score = round2(correct * marksCorrect - wrong * marksNegative);
  const attempted = correct + wrong;
  const accuracy = attempted > 0 ? round2((correct / attempted) * 100) : 0;
  const roundedMax = round2(maxMarks);
  const percentage = roundedMax > 0 ? round2((score / roundedMax) * 100) : 0;

  return {
    score,
    correct,
    wrong,
    unattempted,
    maxMarks: roundedMax,
    accuracy,
    percentage,
  };
}

/**
 * Competition ranking (1, 2, 2, 4) — equal score shares equal rank, no tie-breaker.
 */
export function computeCompetitionRanks<T extends { score: number }>(
  items: T[]
): Array<T & { rank: number }> {
  const sorted = [...items].sort((a, b) => b.score - a.score);
  let lastRank = 0;
  return sorted.map((item, idx) => {
    const prev = idx > 0 ? sorted[idx - 1] : null;
    const rank = prev && item.score === prev.score ? lastRank : idx + 1;
    lastRank = rank;
    return { ...item, rank };
  });
}
