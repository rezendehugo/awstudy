import assert from "node:assert/strict";
import test from "node:test";
import { AIF_C01_V11_FOCUS_OBJECTIVES, CERTIFICATIONS, EXAM_GUIDE_UPDATES } from "../shared/constants.ts";
import { AIF_V11_QUESTIONS } from "../server/aif-v11-questions.ts";
import { validateBankImport } from "../shared/validation.ts";

test("AIF-C01 v1.1 guide update is domain-complete and sourced", () => {
  const certification = CERTIFICATIONS.find((item) => item.id === "aif-c01");
  assert.ok(certification);
  const update = EXAM_GUIDE_UPDATES.find((item) => item.certificationId === "aif-c01");
  assert.ok(update);
  assert.equal(update.guideVersion, certification.guideVersion);
  assert.match(update.source, /^https:\/\/docs\.aws\.amazon\.com\//);
  assert.equal(update.domains.length, certification.domains.length);

  for (const domain of certification.domains) {
    const domainUpdate = update.domains.find((item) => item.domainId === domain.id);
    assert.ok(domainUpdate, `missing domain ${domain.id}`);
    assert.ok(domainUpdate.addedFocus.length > 0, `missing added focus for domain ${domain.id}`);
    assert.ok(domainUpdate.studyActions.length > 0, `missing study actions for domain ${domain.id}`);
  }
});

test("AIF-C01 v1.1 marks MemoryDB as removed instead of active focus", () => {
  const update = EXAM_GUIDE_UPDATES.find((item) => item.certificationId === "aif-c01");
  assert.ok(update);
  const activeFocus = update.domains.flatMap((domain) => domain.addedFocus).join(" ");
  const removedFocus = update.domains.flatMap((domain) => domain.removedFocus).join(" ");

  assert.doesNotMatch(activeFocus, /MemoryDB/i);
  assert.match(removedFocus, /MemoryDB/i);
});

test("AIF-C01 v1.1 targeted pack validates and covers every focus objective", () => {
  const bank = validateBankImport({ version: 1, questions: AIF_V11_QUESTIONS });
  assert.equal(bank.questions.length, AIF_C01_V11_FOCUS_OBJECTIVES.length);
  const questionObjectives = new Set(bank.questions.map((question) => question.objective));

  for (const objective of AIF_C01_V11_FOCUS_OBJECTIVES) {
    assert.equal(questionObjectives.has(objective.objective), true, `missing question for ${objective.objective}`);
  }

  assert.equal(bank.questions.every((question) => question.packId === "official-aif-c01-v1-1"), true);
  assert.equal(bank.questions.every((question) => question.provenance?.validationStatus === "aws-verified"), true);
});

test("learner-facing focus questions do not leak internal revision labels", () => {
  for (const question of AIF_V11_QUESTIONS) {
    assert.equal(/v1\.1/i.test(question.stem), false, question.id);
    assert.equal(question.stem.trim().endsWith("?"), true, question.id);
    assert.equal(question.sources.length > 0, true, question.id);
  }
});
