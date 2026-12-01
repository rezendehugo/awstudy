# AIB-C01 PT-BR Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` to implement this plan task-by-task.

**Goal:** Make AIB-C01 lessons, questions, explanations, and learner copy available in Brazilian Portuguese without changing scoring or provenance.

**Architecture:** Add local PT-BR resources keyed by stable content and question IDs, register them through the existing localization layer, and validate source alignment, completeness, and scoring invariance. Do not call external translation services.

**Tech Stack:** TypeScript, static JSON translation resources, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-01-public-beta-design.md`

## Global Constraints

- Preserve question IDs, option IDs, correct answers, source links, and license notices.
- Include all AIB-C01 original and community questions and the four domain lessons.
- Label AI-assisted copy as an unreviewed draft until a qualified human review is recorded.
- Keep the upstream MIT source data unchanged.
- Do not send question content to external translation services.

## Review Focus

- Every AIB-C01 source question and content section has complete PT-BR text.
- Matching and multiple-response questions preserve stable identifiers and answer semantics.
- No English fallback is presented as complete PT-BR coverage.
- Translation metadata identifies source revision and review state.
- MIT attribution and AWS independence wording remain available in Portuguese.

### Task 1: AIB Localization Data Model and Lesson Copy

**Files:** `src/localization/content.pt-BR.ts`, new `src/localization/aib-content.pt-BR.ts`, `tests/localized-content.test.ts`

- [ ] Add tests for all four AIB-C01 lessons and domain labels returning PT-BR copy while retaining source links.
- [ ] Add reviewed-structure translation resources for AIB lesson text and keep English technical terms where needed for exam recognition.
- [ ] Run localized-content tests.
- [ ] Commit the task.

### Task 2: AIB Question Copy by Domain

**Files:** new `src/localization/generated/aib-c01.pt-BR.json`, `src/localization/questions.pt-BR.ts`, `src/localization/generated.ts`, `tests/localized-content.test.ts`

- [ ] Extend tests to enumerate all 425 AIB-C01 questions, verify every stem/option/explanation is present, and assert answer and option IDs are unchanged.
- [ ] Translate questions in domain-sized batches, preserving source text, answer identifiers, service names, and attribution metadata.
- [ ] Mark resources `machine-draft` and record the exact source-bank revision/hash.
- [ ] Run localization and question-quality tests.
- [ ] Commit the task.

### Task 3: Locale Parity and Human-Review Gate

**Files:** `src/components/Shell.tsx`, `src/localization/`, `tests/localized-content.test.ts`, `docs/CONTENT-LICENSING.md`, `README.md`

- [ ] Add a test that checks learner-visible copy for all three certifications and verifies no AIB English fallback is reported as translated.
- [ ] Ensure Portuguese attribution and draft status are visible wherever translated AIB content is displayed.
- [ ] Add a review record format for reviewer identity, date, source revision, and approval state; leave the publication-ready status blocked until a qualified human reviewer approves the draft.
- [ ] Run localization, question-quality, lint, typecheck, and build checks.
- [ ] Commit the task.
