import assert from "node:assert/strict";
import test from "node:test";
import { SEEDED_QUESTIONS } from "../server/questions.ts";
import { validateBankImport } from "../shared/validation.ts";

test("seed bank contains the planned 130 questions by domain", () => {
  assert.equal(SEEDED_QUESTIONS.length, 130);
  const expected: Record<number, number> = { 1: 26, 2: 30, 3: 34, 4: 20, 5: 20 };
  for (const [domain, count] of Object.entries(expected)) {
    assert.equal(
      SEEDED_QUESTIONS.filter((question) => question.domainId === Number(domain)).length,
      count,
    );
  }
});

test("seed bank validates and includes every supported format", () => {
  const bank = validateBankImport({ version: 1, questions: SEEDED_QUESTIONS });
  assert.equal(bank.questions.length, 130);
  const formats = new Set(bank.questions.map((question) => question.type));
  assert.deepEqual(
    [...formats].sort(),
    ["matching", "multiple_choice", "multiple_response", "ordering"],
  );
});

test("bank validation rejects duplicate IDs and missing sources", () => {
  assert.throws(
    () =>
      validateBankImport({
        version: 1,
        questions: [SEEDED_QUESTIONS[0], SEEDED_QUESTIONS[0]],
      }),
    /unique/,
  );
  const invalid = { ...SEEDED_QUESTIONS[0], sources: [] };
  assert.throws(
    () => validateBankImport({ version: 1, questions: [invalid] }),
    /source/,
  );
});
