import assert from "node:assert/strict";
import test from "node:test";
import * as selection from "../server/selection.ts";
import { AIB_QUESTIONS } from "../server/aib-questions.ts";
import { answersEqual } from "../shared/scoring.ts";

test("choice options can move the correct answer while retaining IDs and scoring", () => {
  assert.equal(typeof selection.shuffleChoiceOptions, "function");
  const original = AIB_QUESTIONS.find((question) => question.type === "multiple_choice")!;
  assert.ok(Array.isArray(original.correctAnswer));
  const result = selection.shuffleChoiceOptions(original, () => 0);
  assert.notDeepEqual(result.options.map((option) => option.id), original.options.map((option) => option.id));
  assert.deepEqual(new Set(result.options.map((option) => option.id)), new Set(original.options.map((option) => option.id)));
  assert.deepEqual(result.correctAnswer, original.correctAnswer);
  assert.equal(answersEqual(result, original.correctAnswer), true);
  assert.notEqual(result.options[0]?.id, original.correctAnswer[0]);
});

test("ordering and matching questions retain their original option order", () => {
  const original = AIB_QUESTIONS[0]!;
  for (const type of ["ordering", "matching"] as const) {
    const question = { ...original, type };
    assert.deepEqual(selection.shuffleChoiceOptions(question, () => 0).options, question.options);
  }
});

test("choice questions with letter-dependent explanations keep their order", () => {
  const question = { ...AIB_QUESTIONS[0]!, explanation: "Option A reverses the relationship." };
  assert.deepEqual(selection.shuffleChoiceOptions(question, () => 0).options, question.options);
});
