import test from "node:test";
import assert from "node:assert/strict";
import questions from "../src/data/questions.json" with { type: "json" };
import { newPractice, readPractice, writePractice, PRACTICE_KEY } from "../src/domain/quickPractice.ts";
import type { Question } from "../src/types.ts";

const bank = questions as Question[];
test("quick practice selects 20 distinct scored questions across all five domains", () => {
  const state = newPractice(bank);
  assert.equal(state.questionIds.length, 20);
  assert.equal(new Set(state.questionIds).size, 20);
  for (const domain of [1, 2, 3, 4, 5]) assert.equal(state.questionIds.filter(id => bank.find(q => q.id === id)?.domainId === domain).length, 4);
});
test("quick practice persists separately and rejects invalid saved data", () => {
  const items = new Map([["awstudy-preview-attempt-v1", "full-attempt"]]);
  const storage = { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => { items.set(key, value); } };
  const state = newPractice(bank);
  writePractice(storage, state);
  assert.deepEqual(readPractice(storage, bank), state);
  assert.equal(items.get("awstudy-preview-attempt-v1"), "full-attempt");
  items.set(PRACTICE_KEY, "garbage");
  assert.equal(readPractice(storage, bank), null);
});
