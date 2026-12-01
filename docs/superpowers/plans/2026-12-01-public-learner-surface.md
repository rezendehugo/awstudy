# Public Learner Surface Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` to implement this plan task-by-task.

**Goal:** Give public visitors a polished, accessible entry into the free AWS certification study app.

**Architecture:** Keep the Vite SPA and add a public, guest-first certification chooser to its home view. Add descriptive static metadata and ensure the active client application has one documented build/run path.

**Tech Stack:** React 19, TypeScript, Vite 8, CSS, Cypress.

**Spec:** `docs/superpowers/specs/2026-12-01-public-beta-design.md`

## Global Constraints

- Present CLF-C02, AIF-C01, and AIB-C01 as equal choices.
- Preserve guest access; no account wall or billing affordance.
- Keep attribution, independence disclosure, and privacy expectations visible.
- Preserve keyboard operation and responsive behavior.
- Do not create or publish a remote site or repository.

## Review Focus

- Every certification card selects the intended track and supports keyboard activation.
- Initial public HTML exposes useful title, description, and social preview metadata.
- A failed API bootstrap leaves a useful recovery path and does not falsely report a ready study session.
- Legal/privacy copy accurately describes guest storage and deletion behavior.
- Removed scaffolding has no imports or scripts in the active Vite/Node path.

### Task 1: Public Certification Chooser

**Files:** `src/components/HomeView.tsx`, `src/App.tsx`, `src/styles.css`, `tests/learner-presentation.test.ts`, `cypress/e2e/overview-visual-accessibility.cy.ts`

**Interfaces:** Extend `HomeView` with an `onSelectCertification(id: CertificationId)` callback; keep the existing `onNavigate` and `onLearn` contracts.

- [ ] Add tests for three equal certification cards and selected-certification transition.
- [ ] Implement the visitor-first chooser, short value explanation, sample study path, and guest-history disclosure.
- [ ] Verify EN and PT-BR copy and mobile/keyboard behavior.
- [ ] Run focused tests and the existing accessibility E2E.
- [ ] Commit the task.

### Task 2: Search and Share Metadata

**Files:** `index.html`, `public/`, `tests/rendered-html.test.mjs`, `package.json`

- [ ] Add descriptive title, description, Open Graph and social-card metadata without inventing a production domain.
- [ ] Use the existing product mark as the preview asset and provide useful no-JavaScript fallback content.
- [ ] Add a rendered-HTML check for title, description, language, and independence wording.
- [ ] Run the HTML check and production build.
- [ ] Commit the task.

### Task 3: Active Runtime Documentation and Cleanup

**Files:** `README.md`, `docs/ARCHITECTURE.md`, unused starter files under `app/`, `worker/`, `build/`, and `next.config.ts`

- [ ] Confirm no active imports, scripts, or workflows depend on the Next/vinext starter files.
- [ ] Remove only verified unused starter scaffolding; retain separately documented examples and Sites metadata.
- [ ] Document the active Vite/Node/SQLite architecture, local commands, and deployment boundary.
- [ ] Run lint, typecheck, tests, and build.
- [ ] Commit the task.
