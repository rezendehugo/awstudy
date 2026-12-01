# Production operations

Production is intentionally fail-closed. Set `APP_MODE=production`; startup then
requires an explicit origin and Supabase credentials. Billing additionally
requires `BILLING_ENABLED=true` and all Stripe test-mode values. Never enable
live-mode Stripe keys until every launch gate below is signed off.

## Environments

Use separate Supabase projects, Stripe modes/configurations, secrets, OAuth
callbacks, and domains for development, staging, and production. Create the
Supabase project in São Paulo when available. Apply migrations through CI and
never edit production tables manually.

## Release sequence

1. Run lint, typecheck, tests, build, dependency audit, and secret scan.
2. Apply migrations to staging and verify row-level security with two unrelated users.
3. Exercise Google and magic-link login, checkout, webhook replay, cancellation,
   account export/deletion, practice, simulation, refresh, and timeout.
4. Restore the latest backup into an isolated project and record the result.
5. Deploy the immutable build; smoke-test public and authenticated routes.
6. Monitor errors, latency, authentication, checkout, webhook failures, database
   capacity, and backup status.

## Service objectives and alerts

- Monthly availability: 99.5%.
- Brazil p95 private API reads: below 500 ms.
- Critical alert acknowledgement: within one business day.
- Page immediately on sustained 5xx errors, failed billing webhooks, authentication
  outage, database exhaustion, or failed backups.

## Launch blockers

- Merchant eligibility and Brazilian tax/fiscal handling confirmed.
- Controller identity, privacy contact, Terms, Privacy Notice, refund/cancellation
  policy, retention schedule, and vendor agreements approved.
- Stripe live mode remains disabled until the blockers are recorded as complete.
- Public build contains no purchased-EPUB text or secrets.

## Backup and incident response

Use managed daily backups plus point-in-time recovery where the selected plan
supports it. Test restoration before launch and quarterly. For an incident:
detect, contain, preserve evidence, rotate affected credentials, assess user and
LGPD impact, notify qualified legal/privacy contacts, recover, and document the
post-incident corrective work.
