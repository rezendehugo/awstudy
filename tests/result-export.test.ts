import assert from "node:assert/strict";
import test from "node:test";
import type { AttemptResult } from "../shared/types.ts";
import { buildAiStudyBrief, buildResultJson, flaggedFocus } from "../src/resultExport.ts";

const result: AttemptResult = {
  attemptId: "test-attempt",
  certificationId: "aif-c01",
  mode: "simulation",
  score: 1,
  scoredTotal: 2,
  percentage: 50,
  unanswered: 0,
  elapsedSeconds: 120,
  readiness: "review",
  domainScores: [{ domainId: 1, correct: 1, total: 2, percentage: 50 }],
  recommendations: ["Review Domain 1"],
  questions: [
    {
      id: "q1",
      certificationId: "aif-c01",
      packId: "test",
      domainId: 1,
      objective: "1.1",
      type: "multiple_choice",
      difficulty: "application",
      stem: "Which learning method fits this scenario?",
      options: [],
      explanation: "safe public explanation",
      sources: ["official source"],
      verifiedAt: "2026-07-22",
      position: 1,
      flagged: false,
      response: ["a"],
      confidence: "low",
      checked: false,
      scored: true,
      feedback: {
        correct: false,
        correctAnswer: ["b"],
        explanation: "safe public explanation",
        distractorExplanations: { a: "secret answer detail" },
      },
    },
  ],
};

const flaggedResult: AttemptResult = {
  ...result,
  questions: result.questions.map((question) => ({ ...question, flagged: true, confidence: "low" as const, response: null })),
};

test("study report contains performance without exporting question wording or answer keys", () => {
  const brief = buildAiStudyBrief(result);
  assert.match(brief, /Fundamentals of AI and ML/);
  assert.match(brief, /AI tutor/);
  assert.match(brief, /Raw practice score: 1\/2 \(50%\)/);
  assert.match(brief, /Review and search index/);
  assert.match(brief, /The AI family and its boundaries/);
  assert.match(brief, /Question references to locate in the app/);
  assert.match(brief, /`q1`/);
  assert.doesNotMatch(brief, /Which learning method/);
  assert.doesNotMatch(brief, /secret answer detail/);
  assert.doesNotMatch(brief, /correctAnswer/);
  assert.doesNotMatch(brief, /\b(?:none|undefined)\b/i);
});

test("study report includes the learner's saved notes with question references", () => {
  const withNote: AttemptResult = { ...result, questions: result.questions.map((question) => ({ ...question, note: "Compare IAM policies\nwith resource policies" })) };
  const report = buildAiStudyBrief(withNote);
  assert.match(report, /Your question notes/);
  assert.match(report, /`q1`/);
  assert.match(report, /Compare IAM policies/);
  assert.match(report, /with resource policies/);
  assert.doesNotMatch(report, /Which learning method/);
  assert.match(buildAiStudyBrief(withNote, "pt-BR"), /Suas anotações/);
});

test("study report omits empty sections instead of placeholder text", () => {
  const emptyFocus: AttemptResult = { ...result, recommendations: [], questions: result.questions.map((question) => ({ ...question, feedback: { ...question.feedback, correct: true }, confidence: "high", stem: "" })) };
  const brief = buildAiStudyBrief(emptyFocus);
  assert.doesNotMatch(brief, /Recommended priorities|Flagged for focused review|none|undefined/i);
  assert.doesNotMatch(brief, /Review and search index|\b(?:none|undefined)\b/i);
});

test("study report handles a missing objective without emitting placeholder words", () => {
  const missingObjective: AttemptResult = {
    ...result,
    questions: result.questions.map((question) => ({ ...question, objective: "", stem: "" })),
  };
  const brief = buildAiStudyBrief(missingObjective);
  assert.match(brief, /Objectives: see concepts below/);
  assert.match(brief, /Question references to locate in the app/);
  assert.doesNotMatch(brief, /\b(?:none|undefined)\b/i);
  assert.doesNotMatch(brief, /Which learning method|correctAnswer|secret answer detail/);
});

test("PT-BR study report localizes the report structure and mapped domain recommendations", () => {
  const localized = buildAiStudyBrief({
    ...result,
    recommendations: ["Review Fundamentals of AI and ML"],
  }, "pt-BR");
  assert.match(localized, /Relatório de estudo — AIF-C01/);
  assert.match(localized, /Desempenho por tema/);
  assert.match(localized, /Fundamentos de IA e aprendizado de máquina/);
  assert.match(localized, /Revise Fundamentos de IA e aprendizado de máquina/);
  assert.match(localized, /Índice de revisão e busca/);
  assert.match(localized, /Conceitos e termos/);
  assert.match(localized, /`q1`/);
  assert.match(localized, /Pedido para um tutor de IA/);
  assert.doesNotMatch(localized, /Recommended priorities|Raw practice score|correctAnswer|Which learning method/);
});

test("JSON export is compact and answer-key free", () => {
  const exported = buildResultJson(result);
  assert.match(exported, /missedTopics/);
  assert.doesNotMatch(exported, /correctAnswer/);
  assert.doesNotMatch(exported, /distractorExplanations/);
});

test("flagged questions become prioritized, answer-safe focus evidence", () => {
  const focus = flaggedFocus(flaggedResult);
  assert.equal(focus.length, 1);
  assert.equal(focus[0]?.priority, "highest");
  const brief = buildAiStudyBrief(flaggedResult);
  const exported = buildResultJson(flaggedResult);
  assert.match(brief, /Flagged for focused review/);
  assert.match(brief, /`q1`.*flagged, low confidence/);
  assert.match(brief, /does not include question wording, choices, or answers/);
  assert.doesNotMatch(brief, /Status: unanswered|Which learning method/);
  assert.doesNotMatch(brief, /\b(?:none|undefined)\b/i);
  assert.match(exported, /"schemaVersion": 2/);
  assert.match(exported, /"flaggedFocus"/);
  assert.doesNotMatch(exported, /correctAnswer/);
  assert.doesNotMatch(exported, /distractorExplanations/);
});
