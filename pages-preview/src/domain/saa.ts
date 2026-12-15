import type { Question } from "../types.ts";
export const saaAttemptKey = "awstudy-preview-saa-attempt-v1";
export const saaPracticeKey = "awstudy-preview-saa-practice-v1";
export function selectSaaExam(bank: Question[], random: () => number = Math.random): Question[] {
  const scored = [15, 13, 12, 10], unscored = [4, 4, 4, 3];
  const chosen = scored.flatMap((count, i) => {
    const candidates = bank.filter(q => q.domainId === i + 1).slice();
    for (let j = candidates.length - 1; j > 0; j--) { const k = Math.floor(random() * (j + 1)); [candidates[j], candidates[k]] = [candidates[k]!, candidates[j]!]; }
    if (candidates.length < count + unscored[i]!) throw new Error("Insufficient SAA questions");
    return candidates.slice(0, count + unscored[i]!).map((q, index) => ({ ...q, scored: index < count }));
  });
  for (let j = chosen.length - 1; j > 0; j--) { const k = Math.floor(random() * (j + 1)); [chosen[j], chosen[k]] = [chosen[k]!, chosen[j]!]; }
  return chosen;
}

// The upstream bank orders correct choices first; stable shuffling avoids positional cues
// while preserving option IDs and the learner's saved answers across reloads.
export function shuffleSaaOptions<T>(options: T[], questionId: string): T[] {
  let seed = 2166136261;
  for (const char of questionId) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  const result = [...options];
  for (let index = result.length - 1; index > 0; index--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const swap = Math.floor((seed / 4294967296) * (index + 1));
    [result[index], result[swap]] = [result[swap]!, result[index]!];
  }
  return result;
}
