# Production operations

The v1 public beta uses guest sessions and SQLite. Accounts, OAuth, and billing
are disabled. Set `BILLING_ENABLED=false` and leave Supabase and Stripe credentials
unset.

## Environments

Set `APP_MODE=production` and use the public HTTPS origin served by the TLS proxy
as `APP_ORIGIN`. Use the browser's origin format, with no path or trailing slash.
Bind Node to `HOST=127.0.0.1` and direct the TLS proxy to `127.0.0.1:4173`.
Keep separate origins, SQLite databases, and backup destinations for staging and
production. Follow the [EC2 setup and maintenance runbook](../deploy/EC2-T3-MICRO.md).

## Release checks

Run the same checks as CI with Node.js 24 and the workflow's Python version:

```sh
npm run scan:secrets
npm run audit:dependencies
npm ci --no-audit
npm run typecheck
npm test
npm run lint
npm run build
npm run e2e
npm run labs:test
npm run translation:test
```

- `scan:secrets` runs locally without dependencies or network access. It checks
  tracked and unignored files in the worktree and changed staged files for common
  AWS, GitHub, Stripe, and OpenAI credential formats, PEM private keys, and
  literal assignments to known credential variables in source and configuration.
  It recognizes quoted values on the same line as the assignment operator or
  on the immediately following line. Logs report the rule, line number, and a
  file number. To resolve the number privately, deduplicate the NUL-separated
  output of `git ls-files -z --cached --others --exclude-standard`, then order
  paths using JavaScript's default `.sort()` and count from 1.
  The scan skips Git history, ignored untracked files, worktree symlinks, binary
  files, and files larger than 8 MiB. Review undetected formats, deployment
  configuration, and the release archive separately.
- `audit:dependencies` submits locked npm package names and versions to the
  configured npm registry before installation. It includes development and
  transitive dependencies. It exits nonzero if the registry reports a high or
  critical advisory or the audit cannot complete. Review lower-severity findings
  and dependencies outside npm separately.

## Staging smoke checks

- [ ] Start the guest-only build using production settings and synthetic data.
- [ ] Check `/health` through HTTPS and on loopback. Check that mutating API
  requests accept the configured HTTPS origin and reject an unrelated origin.
- [ ] Open all three certifications in English and Brazilian Portuguese. Start
  practice and simulation, save an answer, refresh and resume, submit, and
  review the result. Exercise one timed attempt through expiry.
- [ ] Verify separate browser sessions have separate histories. Clear one
  session's history, confirm its cookie expires, and verify the other history
  remains available.
- [ ] Verify the build's attribution and approved privacy/contact text, then run
  the isolated backup restore check.

## Immutable release and rollback

- [ ] Record the Git commit, build timestamp, archive checksum, staging smoke
  result, and release owner. Store the archive under that commit and promote the
  same bytes from staging to production.
- [ ] Review archive contents for purchased EPUB text, local databases, and
  credentials. Verify [content publication rules](CONTENT-LICENSING.md).
- [ ] Take a verified pre-release backup. Record the current release directory
  and backup identifier, and retain the previous release archive.
- [ ] Unpack the verified artifact into a fresh versioned directory. Switch
  `current`, restart the service, then check HTTPS readiness and run a guest
  practice smoke test. Record the deployment and monitor errors and latency.
- [ ] Roll back if readiness fails, the guest smoke test fails, or sustained 5xx
  errors appear. Repoint `current` to the previous verified release, restart,
  check readiness, and repeat the smoke test. Preserve SQLite history when the
  previous version can read it.
- [ ] If the database requires recovery, stop the service, preserve the affected
  database for incident review, verify the chosen backup in isolation, and
  record the interval of guest activity that the recovery would lose before
  restoring the database.

## Backup and restore

- [ ] Schedule a daily maintenance window. Stop the service before checkpoint
  and backup, use `scripts/maintain-db.mjs`, and restart it before checking
  readiness. Record failed backups and confirm the service recovered.
- [ ] Store verified backups privately. Record the backup identifier, checksum,
  time, and approved expiry. Restrict access to backups and restore copies.
- [ ] Before launch and quarterly, copy a backup into a separate directory.
  Run SQLite integrity and study-data checks, record the result, and remove the
  temporary copy. Use the [EC2 restore procedure](../deploy/EC2-T3-MICRO.md#verify-an-isolated-restore).
- [ ] During recovery, reapply known guest deletions where possible and record
  the disposition of restored data under the approved deletion procedure.

## Monitoring and incident response

- [ ] Check public HTTPS readiness and track 5xx, response latency, disk space,
  and the age and result of the last backup. Use 99.5% monthly availability and
  a Brazil p95 guest API read target below 500 ms.
- [ ] Assign an owner and escalation path before launch. Page on sustained 5xx,
  database exhaustion, or failed backups. Record acknowledgement and recovery.
- [ ] Review proxy and process logs for accidental collection of cookies, request
  bodies, or secrets. Apply the approved access and retention settings before
  collecting operational logs.
- [ ] During an incident, contain the issue, preserve relevant evidence with
  restricted access, assess impact, escalate to the approved privacy contact,
  recover, and record follow-up actions.

## Public launch blockers

- [ ] Verify the controller's legal identity and publish an approved privacy
  contact. Both are pending.
- [ ] Obtain qualified review and approval of the Terms, Privacy Notice, legal
  bases, rights request process, and incident notification process.
- [ ] Approve retention and deletion rules for attempts, revocations, backups,
  and operational logs. Verify host, logging, and backup locations, vendors,
  agreements, and any applicable transfer arrangements.
- [ ] Verify the staging smoke tests, isolated restore, monitoring ownership,
  and artifact review. See the [guest data inventory](DATA-INVENTORY.md).
