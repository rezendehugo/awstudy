# Production operations

The v1 public beta uses guest sessions and SQLite. Accounts, OAuth, and billing
are disabled. Set `BILLING_ENABLED=false` and leave Supabase and Stripe credentials
unset.

## Environments

Set `APP_MODE=production` and set `APP_ORIGIN` to the public HTTPS origin
served by the TLS proxy. Use the browser's origin format, such as
`https://study.example.com`, with no path or trailing slash. Production startup
rejects a missing or invalid HTTPS origin.

Bind Node to `HOST=127.0.0.1` and direct the TLS proxy to `127.0.0.1:4173`.
Use separate origins and SQLite databases for staging and production.

## Release sequence

1. Run lint, typecheck, tests, build, dependency audit, and secret scan.
2. Verify that staging starts in production mode with guest-only configuration.
3. Exercise guest practice, simulation, refresh, and timeout over HTTPS. Check
   that separate browsers see only their own history.
4. Restore the latest SQLite backup to an isolated location and record the result.
5. Deploy the immutable build and smoke-test the public guest routes over HTTPS.
6. Monitor errors, latency, database capacity, and backup status.

## Service objectives and alerts

- Monthly availability: 99.5%.
- Brazil p95 guest API reads: below 500 ms.
- Critical alert acknowledgement: within one business day.
- Page immediately on sustained 5xx errors, database exhaustion, or failed backups.

## Launch blockers

- Controller identity, privacy contact, Terms, Privacy Notice, retention schedule,
  and vendor agreements approved.
- Public build contains no purchased-EPUB text or secrets.

## Backup and incident response

Take daily SQLite backups and test restoration before launch and quarterly.
For an incident, detect, contain, preserve evidence, rotate affected
credentials, assess user and LGPD impact, notify qualified legal/privacy
contacts, recover, and document the post-incident corrective work.
