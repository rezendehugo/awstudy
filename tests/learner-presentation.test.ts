import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { AIF_V11_QUESTIONS } from "../server/aif-v11-questions.ts";
import { learnerCertifications, learnerContent, learnerCoverage, learnerPresentation } from "../server/learner-bootstrap.ts";
import { SEEDED_QUESTIONS } from "../server/questions.ts";
import { CERTIFICATIONS } from "../shared/constants.ts";
import type { ContentSection, ObjectiveCoverage } from "../shared/types.ts";

const forbiddenPresentationCopy = /\bv\d+(?:\.\d+)+\b|guide version|publication date|verification date|\bDomain\s+\d+\b|\bObjective\s+\d+(?:\.\d+)*\b/i;

test("learner bootstrap mapper strips source-guide metadata", () => {
  const content: ContentSection[] = [{
    id: "sample", certificationId: "aif-c01", domainId: 1, title: "Sample", overview: "Study this", topics: [], comparisons: [],
    theory: [{ id: "idea", objective: "1.1", title: "Idea", summary: "", paragraphs: [], keyPoints: [], examFocus: "" }], traps: [], recall: [],
    sources: [], verifiedAt: "2026-09-24",
  }];
  const coverage: ObjectiveCoverage[] = [{
    certificationId: "aif-c01", domainId: 1, objective: "1.1", label: "A learner topic", source: "https://example.com", status: "added", learnSections: 1, questionCount: 2, verifiedAt: "2026-09-24",
  }];
  const payload = JSON.stringify(learnerPresentation({
    certifications: learnerCertifications(CERTIFICATIONS),
    content: learnerContent(content),
    coverage: learnerCoverage(coverage),
  }));

  assert.doesNotMatch(payload, /guideVersion|verifiedAt|"objective"/);
  assert.doesNotMatch(payload, forbiddenPresentationCopy);
});

test("question stems and explanations are free of internal guide labels", () => {
  for (const question of [...SEEDED_QUESTIONS, ...AIF_V11_QUESTIONS]) {
    assert.doesNotMatch(`${question.stem}\n${question.explanation}`, forbiddenPresentationCopy, question.id);
  }
});

test("learner navigation contains only the five study destinations", () => {
  const shell = readFileSync(resolve("src/components/Shell.tsx"), "utf8");
  for (const label of ["Home", "Learn", "Practice", "Simulation", "Results"]) {
    assert.match(shell, new RegExp(`label: "${label}"`));
  }
  assert.match(shell, /<footer className="app-footer">/);
  assert.match(shell, /CloudCertPrep MIT license/);
  assert.doesNotMatch(shell, /Question bank|Legal & privacy|Coverage|Algorithms|Roadmap/);
  assert.doesNotMatch(shell, /sidebar-note|guideVersion|verifiedAt/);
});
