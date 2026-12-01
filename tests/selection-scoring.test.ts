import assert from "node:assert/strict";
import test from "node:test";
import { SEEDED_QUESTIONS } from "../server/questions.ts";
import { selectQuestions } from "../server/selection.ts";
import { answersEqual, readinessFor } from "../shared/scoring.ts";

test("simulation selects 65 questions with 50 scored and 15 hidden unscored", () => {
  const result = selectQuestions(SEEDED_QUESTIONS, { mode: "simulation", certificationId: "aif-c01" });
  assert.equal(result.selected.length, 65);
  assert.equal(result.selected.filter((item) => item.scored).length, 50);
  assert.equal(result.selected.filter((item) => !item.scored).length, 15);
  assert.equal(result.durationSeconds, 90 * 60);
  const expected: Record<number, number> = { 1: 13, 2: 15, 3: 17, 4: 10, 5: 10 };
  for (const [domain, count] of Object.entries(expected)) {
    assert.equal(
      result.selected.filter((item) => item.question.domainId === Number(domain)).length,
      count,
    );
  }
});

test("a second simulation avoids prior questions when the bank has capacity", () => {
  const first = selectQuestions(SEEDED_QUESTIONS, { mode: "simulation", certificationId: "aif-c01" });
  const used = new Set(first.selected.map((item) => item.question.id));
  const second = selectQuestions(SEEDED_QUESTIONS, { mode: "simulation", certificationId: "aif-c01" }, used);
  assert.equal(
    second.selected.filter((item) => used.has(item.question.id)).length,
    0,
  );
});

test("exact scoring handles selection, ordering, and matching", () => {
  assert.equal(
    answersEqual(
      { type: "multiple_response", correctAnswer: ["a", "c"] },
      ["c", "a"],
    ),
    true,
  );
  assert.equal(
    answersEqual(
      { type: "ordering", correctAnswer: ["a", "b", "c"] },
      ["b", "a", "c"],
    ),
    false,
  );
  assert.equal(
    answersEqual(
      { type: "matching", correctAnswer: { p1: "m1", p2: "m2" } },
      { p2: "m2", p1: "m1" },
    ),
    true,
  );
});

test("readiness thresholds are explicit", () => {
  assert.equal(readinessFor(80), "strong");
  assert.equal(readinessFor(70), "developing");
  assert.equal(readinessFor(69), "review");
});
