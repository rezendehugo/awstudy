import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { cloudCertPrepQuestions } from "../server/cloudcertprep.ts";
import { selectQuestions } from "../server/selection.ts";
import { validateQuestion } from "../shared/validation.ts";

test("pinned CloudCertPrep banks import with expected totals", () => {
  const aif = cloudCertPrepQuestions("aif-c01");
  const clf = cloudCertPrepQuestions("clf-c02");
  assert.equal(aif.length, 419);
  assert.equal(clf.length, 1050);
  assert.deepEqual(aif.map(validateQuestion).length, 419);
  assert.deepEqual(clf.map(validateQuestion).length, 1050);
});

test("CloudCertPrep manifest pins provenance and expected distributions", () => {
  const manifest = JSON.parse(readFileSync(resolve("vendor/cloudcertprep/manifest.json"), "utf8")) as {
    repository: string;
    commitSha: string;
    license: string;
    certifications: Record<string, { questionCount: number; domains: number[] }>;
  };
  assert.equal(manifest.repository, "https://github.com/nastaso/cloudcertprep");
  assert.equal(manifest.commitSha, "9367b00d9f5b39676f4ec3413304d91a7dccbbfb");
  assert.equal(manifest.license, "MIT");
  assert.deepEqual(manifest.certifications["aif-c01"]?.domains, [133, 80, 104, 54, 48]);
  assert.deepEqual(manifest.certifications["clf-c02"]?.domains, [187, 247, 384, 232]);
});

test("CLF-C02 creates a certification-scoped full simulation", () => {
  const bank = cloudCertPrepQuestions("clf-c02");
  const result = selectQuestions(bank, { mode: "simulation", certificationId: "clf-c02" });
  assert.equal(result.selected.length, 65);
  assert.equal(result.selected.filter((item) => item.scored).length, 50);
  assert.equal(result.durationSeconds, 90 * 60);
  assert.equal(result.selected.every((item) => item.question.certificationId === "clf-c02"), true);
});

test("importer converts ordering and matching questions", () => {
  const bank = cloudCertPrepQuestions("aif-c01");
  assert.equal(bank.some((question) => question.type === "ordering"), true);
  assert.equal(bank.some((question) => question.type === "matching"), true);
});
