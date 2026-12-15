import assert from "node:assert/strict";
import test from "node:test";
import { CERTIFICATIONS, certificationById } from "../shared/constants.ts";
import { validateStartAttempt } from "../shared/validation.ts";
import { selectQuestions } from "../server/selection.ts";
import type { CertificationId, Question } from "../shared/types.ts";

const saa = "saa-c03" as CertificationId;

test("SAA is a selectable associate certification with the official exam structure", () => {
  assert.ok(CERTIFICATIONS.some((certification) => certification.id === saa));
  const certification = certificationById(saa);
  assert.equal(certification.shortName, "SAA-C03");
  assert.equal(certification.level, "associate");
  assert.equal(certification.examQuestionCount, 65);
  assert.equal(certification.examDurationMinutes, 130);
  assert.equal(certification.scoredQuestionCount, 50);
  assert.deepEqual(certification.domains.map((domain) => domain.weight), [30, 26, 24, 20]);
  assert.equal(validateStartAttempt({ certificationId: saa, mode: "simulation" }).certificationId, saa);
});

test("SAA simulation uses its own questions, timing, and weighted scored domains", () => {
  const bank: Question[] = [1, 2, 3, 4].flatMap((domainId) => Array.from({ length: 50 }, (_, index) => ({
    id: `saa-${domainId}-${index}`, certificationId: saa, packId: "saa-test", domainId,
    objective: `${domainId}.1`, type: "multiple_choice", difficulty: "application",
    stem: "Example", options: [{ id: "A", text: "A" }], correctAnswer: ["A"], explanation: "A",
    distractorExplanations: {}, sources: ["https://docs.aws.amazon.com/"], verifiedAt: "2026-12-15",
  } as Question)));
  const selected = selectQuestions(bank, { certificationId: saa, mode: "simulation" });
  assert.equal(selected.durationSeconds, 130 * 60);
  assert.equal(selected.selected.length, 65);
  assert.equal(selected.selected.filter((entry) => entry.scored).length, 50);
  assert.equal(new Set(selected.selected.map((entry) => entry.question.id)).size, 65);
  assert.deepEqual([1, 2, 3, 4].map((domain) => selected.selected.filter((entry) => entry.scored && entry.question.domainId === domain).length), [15, 13, 12, 10]);
});
