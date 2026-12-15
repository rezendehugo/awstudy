import type { Question, Response } from "../types.ts";

export const PRACTICE_KEY = "awstudy-preview-practice-v1";
type StorageReader = Pick<Storage, "getItem">;
type StorageWriter = Pick<Storage, "setItem">;
export interface QuickPracticeState {
  version: 1;
  status: "active" | "submitted";
  questionIds: string[];
  position: number;
  answers: Record<string, Response>;
}

export function newPractice(questions: Question[], track: "aif" | "saa" = "aif"): QuickPracticeState {
  const questionIds = (track === "saa" ? [1, 2, 3, 4] : [1, 2, 3, 4, 5]).flatMap((domainId) => {
    const candidates = questions.filter((question) => question.scored && question.domainId === domainId);
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j]!, candidates[i]!];
    }
    return candidates.slice(0, track === "saa" ? 5 : 4).map((question) => question.id);
  });
  if (questionIds.length !== 20) throw new Error("Quick practice requires four scored questions in each domain");
  return { version: 1, status: "active", questionIds, position: 0, answers: {} };
}

export function readPractice(storage: StorageReader, questions: Question[], key = PRACTICE_KEY): QuickPracticeState | null {
  try {
    const state = JSON.parse(storage.getItem(key) ?? "null") as QuickPracticeState | null;
    const known = new Set(questions.map((question) => question.id));
    if (!state || state.version !== 1 || !["active", "submitted"].includes(state.status)
      || !Array.isArray(state.questionIds) || state.questionIds.length !== 20
      || new Set(state.questionIds).size !== 20 || !state.questionIds.every((id) => known.has(id))
      || !Number.isInteger(state.position) || state.position < 0 || state.position >= 20
      || !state.answers || typeof state.answers !== "object" || Array.isArray(state.answers)) return null;
    return state;
  } catch { return null; }
}

export function writePractice(storage: StorageWriter, state: QuickPracticeState, key = PRACTICE_KEY): void {
  try { storage.setItem(key, JSON.stringify(state)); } catch { /* The current session still works without browser storage. */ }
}
