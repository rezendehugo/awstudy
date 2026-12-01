# AWS Certification Study Lab Public Beta Design

## Intent

Prepare the existing AWS Certification Study Lab for a credible, free, public beta that helps learners study for CLF-C02, AIF-C01, and AIB-C01. Present all three certifications equally and make Brazilian Portuguese a complete launch language.

## Goals

- Keep practice guest-first; accounts and billing are out of the v1 learner flow.
- Make the public entry explain the product, certification choices, privacy expectations, and independent content provenance.
- Provide complete PT-BR learner-facing content for all three certifications, with AI-generated translations clearly disclosed until a qualified human reviewer approves them.
- Operate the existing Vite client, Node API, and SQLite database safely as a single-host beta.
- Document reproducible quality, backup, restore, release, and rollback procedures.

## Non-goals

- Do not create or configure AWS resources, DNS, TLS certificates, OAuth clients, Stripe, Supabase, or external monitoring accounts as part of local implementation.
- Do not push code or publish the source repository. Source visibility and licensing remain undecided.
- Do not claim AWS affiliation or represent practice questions as official, leaked, or memorized exam content.
- Do not send learner data or question content to external translation services.

## Current State and Constraints

- The active learner application is the Vite SPA in `src/`, served by the Node API in `server/`; SQLite stores attempts under a guest identifier.
- The repository has no commits or remote. A local baseline commit and an isolated worktree are authorized before implementation.
- Existing question banks preserve MIT attribution for CloudCertPrep and the AIB-C01 community pack. Their licenses, notices, source revisions, answer identifiers, and provenance must remain intact.
- AIF-C01 and CLF-C02 already have PT-BR resources; AIB-C01 content currently remains English in the Portuguese interface.
- Public launch remains gated on owner/controller identity, contact details, final retention wording, and qualified legal/privacy review. A beta implementation must keep placeholders visible and must not present drafts as approved legal advice.
- Deployment is a later, separately gated action. The initial operational target is one AWS Node host with persistent SQLite storage behind HTTPS; no remote identity or region has been supplied.

## Approaches Considered

1. Keep the current guest-first Node/SQLite architecture and harden it for a small beta. This minimizes refactoring and matches the existing deployment runbook; it has a single-host scale and availability ceiling.
2. Migrate immediately to managed PostgreSQL and authenticated sessions. This supports multi-instance growth but adds account and data-layer work that v1 does not need.
3. Rebuild as a static client with browser-only progress. This reduces server operations but changes the current persisted-attempt behavior and requires a larger rewrite.

Use approach 1 for v1. Revisit a managed database when actual traffic or account sync requires it.

## Required Behavior

- A visitor can understand the offer, choose any of the three certifications, and start learning or practicing without creating an account.
- The application states that guest history is tied to the current browser and explains how to clear it.
- Production mode starts without Supabase or Stripe credentials when billing is disabled.
- Guest attempt data has a documented retention default of 180 days from the last attempt activity, can be cleared by the visitor, and can be restored from a tested SQLite backup.
- A cleared guest identifier is revocable: overlapping requests cannot renew its cookie or recreate its study history. Retain only the hashed revocation marker for the maximum remaining cookie lifetime.
- Portuguese translations preserve question IDs, answer IDs, scoring, provenance, and license attribution. AI translation drafts remain labeled as drafts until human review is recorded.
- Missing or failed requests do not expose internal exception messages to public clients.
- No production deploy, remote repository setup, or external account configuration occurs without the exact target and required authorization.

## Acceptance

- CI passes typecheck, lint, unit tests, build, end-to-end tests, Python lab tests, translation tests, content checks, and secret/dependency checks.
- Staging procedures cover all certifications, guest ownership, PT-BR content, HTTPS/cookies, backup restore, monitoring, and rollback.
- Public launch remains blocked while controller/contact/legal review fields are unresolved.
