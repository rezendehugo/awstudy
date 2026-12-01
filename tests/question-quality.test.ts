import assert from "node:assert/strict";
import test from "node:test";
import { cloudCertPrepQuestions } from "../server/cloudcertprep.ts";
import { AIF_V11_QUESTIONS } from "../server/aif-v11-questions.ts";
import { SEEDED_QUESTIONS } from "../server/questions.ts";
import { validateQuestion } from "../shared/validation.ts";

test("every question is renderable and has an unambiguous answer", () => {
  const questions = [...SEEDED_QUESTIONS, ...AIF_V11_QUESTIONS, ...cloudCertPrepQuestions("aif-c01")];
  const ids = new Set<string>();
  for (const question of questions) {
    assert.equal(ids.has(question.id), false, `duplicate ${question.id}`);
    ids.add(question.id);
    assert.doesNotThrow(() => validateQuestion(question));
    assert.ok(question.stem.trim().length >= 20, `${question.id}: stem too short`);
    assert.ok((question.options.length >= 2) || (question.matchPrompts?.length ?? 0) >= 2, `${question.id}: too few options`);
    assert.ok(question.sources.length > 0, `${question.id}: missing source`);
    if (question.type === "multiple_choice") assert.equal(question.correctAnswer.length, 1, question.id);
    if (question.type === "multiple_response") assert.ok(Array.isArray(question.correctAnswer) && question.correctAnswer.length >= 2, question.id);
  }
});
