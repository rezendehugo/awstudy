# Guest Production Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` to implement this plan task-by-task.

**Goal:** Make the free guest-first Node/SQLite app safe to run in production as a small public beta.

**Architecture:** Keep the current Node API and SQLite persistence. Production guest mode requires an explicit HTTPS origin, uses a 180-day inactivity retention policy, provides visitor-controlled deletion, and keeps auth/billing disabled.

**Tech Stack:** Node.js 24+, TypeScript, `node:sqlite`, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-01-public-beta-design.md`

## Global Constraints

- Do not add account, OAuth, Stripe, or Supabase requirements to the v1 guest path.
- Store no card data, raw guest token, or unnecessary visitor data.
- Guest history is retained for 180 days from last attempt activity and can be deleted by its visitor.
- Public errors do not include internal exception details.
- No cloud resource, DNS, TLS, remote Git, or external account mutation is part of this plan.

## Review Focus

- Production boot without Supabase values; require a valid HTTPS `APP_ORIGIN`.
- Visitor deletion cannot affect another visitor's attempts and expires the guest cookie.
- Retention cleanup preserves recently active data and removes stale attempts safely.
- SQLite backups remain restorable when the service is stopped for the documented maintenance window.
- Proxy headers are trusted only when the immediate peer is loopback.

### Task 1: Guest-Only Production Configuration

**Files:** `server/config.ts`, `.env.example`, `deploy/aws-study-lab.t3micro.env.example`, `docs/PRODUCTION.md`, `tests/production-foundation.test.ts`

**Interfaces:** Production startup continues to use `assertProductionConfig()`; it validates explicit HTTPS `APP_ORIGIN` and does not require Supabase when `BILLING_ENABLED=false`.

- [ ] Add tests for valid guest-only production config, missing origin, and non-HTTPS origin.
- [ ] Update production validation and deployment examples so Node binds to `127.0.0.1` behind a TLS proxy.
- [ ] Update the operations guide to state that accounts and billing are disabled for v1.
- [ ] Run the focused tests, then `npm run typecheck` and `npm test`.
- [ ] Commit the task.

### Task 2: Guest Data Controls and Retention

**Files:** `server/database.ts`, `server/guest-session.ts`, `server/index.ts`, `src/api.ts`, `src/components/Shell.tsx`, `tests/database.test.ts`, `tests/production-foundation.test.ts`

**Interfaces:** Add database operations to delete all attempts for a hashed guest ID, record a temporary hashed revocation marker, and remove attempts with no activity in 180 days. Add `DELETE /api/guest-data`; it deletes only the current visitor's data and expires the guest cookie. Overlapping requests for a revoked ID cannot renew the cookie or recreate attempts. Unexpected API exceptions return generic 5xx responses; known client validation errors keep their safe messages. Expose a confirmation control in the About/privacy surface.

- [ ] Add failing database and route tests for stale-row deletion, ownership isolation, and cookie expiration.
- [ ] Add tests proving stale in-flight requests cannot renew a revoked cookie or create attempts, and unexpected API errors do not disclose internal messages.
- [ ] Implement 180-day inactivity cleanup only in production and the visitor-controlled deletion route.
- [ ] Add a clear-history control with an explicit confirmation and localized status copy.
- [ ] Run focused tests and the full unit suite.
- [ ] Commit the task.

### Task 3: Server Boundary and Backup Safety

**Files:** `server/index.ts`, `server/security.ts`, `scripts/maintain-db.mjs`, `deploy/EC2-T3-MICRO.md`, `tests/production-foundation.test.ts`

- [ ] Add tests that rate limits do not trust spoofed forwarded headers.
- [ ] Bound and prune the in-memory rate-limit map; keep forwarded address handling restricted to loopback peers.
- [ ] Make the health endpoint report only process readiness and avoid exposing runtime details.
- [ ] Document a stop/checkpoint/backup/restart maintenance sequence and restore verification.
- [ ] Run focused tests and the full unit suite.
- [ ] Commit the task.

### Task 4: CI Release Checks and Launch Runbook

**Files:** `.github/workflows/quality.yml`, `package.json`, `scripts/`, `docs/PRODUCTION.md`, `docs/DATA-INVENTORY.md`

- [ ] Add a local secret scan and dependency audit command to CI without introducing external CI actions.
- [ ] Add release, rollback, backup-restore, and monitoring checklists; retain the explicit legal/privacy launch blockers.
- [ ] Verify CI command scripts fail on a known test fixture without storing real secrets.
- [ ] Run all existing quality commands.
- [ ] Commit the task.
