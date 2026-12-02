# Guest beta data inventory

This is a draft inventory of the v1 guest flow. Final retention, legal bases,
and operator and vendor details require approval before public launch.

| Data | Purpose | Location and access | Implemented behavior or open decision |
|---|---|---|---|
| Opaque guest token | Recognize a returning browser | Secure, HttpOnly, SameSite=Lax cookie. Node receives the token with requests and derives a guest ID. | 180-day cookie lifetime, renewed during eligible activity. Clearing guest history expires the cookie. SQLite stores the hash. |
| Hashed guest ID, attempts, question snapshots, responses, notes, confidence, flags, and timestamps | Resume study and show results | SQLite on the Node host and its backups. Guest requests access only their own history. Host and backup access require an approved operator policy. | The production job removes attempts 180 days after the latest qualifying activity. Starting an attempt, saving a response or note, checking a practice answer, or submitting an attempt counts as activity. The visitor can clear the current browser's live history immediately. |
| Hashed guest revocation marker | Prevent an old cookie or overlapping request from recreating deleted history | SQLite and its backups. | The marker expires after 180 days. Startup and periodic maintenance remove expired markers. |
| Client IP used for rate limiting | Limit abusive API traffic | Bounded process memory on the Node host. The TLS proxy can supply the client address. | API rate windows expire after 60 seconds and old entries are pruned on subsequent traffic. Proxy logging and retention settings require approval. |
| Locale, focus mode, and atmosphere | Remember interface preferences | Browser local storage. | The browser retains settings until cleared. |
| Downloaded study report | Let visitors keep a copy of their results | Browser download, under the visitor's control. | The visitor manages the downloaded copy. |
| Backup copies and operational logs | Recover SQLite and diagnose incidents | Approved private backup location and host or proxy logging, once selected. | Backup and log retention, location, access, and deletion handling are pending. SQLite backups can retain live-deleted data until backup expiry. |

Accounts, OAuth, billing, and card collection are disabled for v1. Confirm the
public deployment matches this inventory and update it before adding a new
collection, export, or vendor.

## Decisions required before public launch

- [ ] Publish the verified controller identity and privacy contact.
- [ ] Approve the legal bases and the procedures for rights requests, deletion,
  and incident notification through qualified legal/privacy review.
- [ ] Approve live data, backup, and log retention. Document how guest deletions
  are handled after a restore and verify the tested procedure.
- [ ] Record production data locations, operator access, vendors and subprocessors,
  vendor agreements, and applicable international transfer arrangements.
- [ ] Publish the approved Terms and Privacy Notice. See the
  [production launch checks](PRODUCTION.md#public-launch-blockers).
