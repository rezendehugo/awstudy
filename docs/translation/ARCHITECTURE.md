# Translation Engine architecture and DDIA guide

## Decision

The first release is a standalone Python CLI for finite datasets. It uses generic JSONL, SQLite in WAL mode, interchangeable translation and review providers, deterministic validation, and immutable exports. It does not import the study app, expose a network service, configure Tailscale, or require a cloud provider.

```text
generic JSONL -> deduplicate -> SQLite queue -> translator -> deterministic QA
                                              -> reviewer when selected
                                              -> checksummed snapshot
                                              -> explicit application adapter
```

English input is authoritative. Translation is derived data. A source, glossary, prompt, or provider revision creates a new derivation instead of overwriting provenance.

## State and consistency

Segments move through `queued -> translating -> translated -> checking -> revising -> completed`. Exceptional states are `retry_wait`, `needs_human`, `cancelled`, and `dead_letter`.

- Job creation and its segments are committed atomically.
- Workers claim rows with renewable leases, so crashed work can be reclaimed.
- Progress is eventually consistent; a partial job is never exportable.
- Export requires every segment to complete and writes one internally consistent checksum.
- Promotion re-hashes the current source and rejects stale output.
- Repeated identical submissions return the existing job through an idempotency key.

## Provider boundary

Translator and reviewer choices are independent: local/local, local/remote, remote/local, or remote/remote. Fake and passthrough providers make recovery and contract tests deterministic.

Local providers receive only protected text. Remote providers are disabled by default and require an explicit model, `--allow-remote`, `--confirm-remote`, an external key, a visible preflight, and hard request/token/cost limits. The result records the requested model, actual model returned, response ID, and token usage.

The OpenAI adapter uses the Responses API with strict JSON Schema and `store: false`. Batch requests are prepared as JSONL with stable request IDs; upload, status, and download are separate explicit actions.

## Reliability and backpressure

- At-least-once execution plus lease ownership gives effectively-once commits.
- Bounded attempts move poison segments to `dead_letter`.
- Queue and batch limits protect memory and reviewer capacity.
- `needs_human` is a normal safety result, not a silent success.
- Publishable and research-only work use separate database files.
- Ordinary logs contain state and reason codes, never source or translation text.

## Scaling path

1. One machine: SQLite/WAL and synchronous CLI workers.
2. Several processes on one machine: keep SQLite, shorten transactions, measure lock time.
3. Several machines: PostgreSQL for state plus an outbox to NATS JetStream or Redis Streams.
4. High volume: partition by document, keep immutable snapshots in object storage, and retain checksums/provenance in PostgreSQL.

Global ordering is unnecessary; ordering matters only inside a source group.

## DDIA exercises

1. Kill a worker after it claims a segment; verify lease recovery.
2. Submit the same dataset twice; verify one job identity.
3. Restrict queue capacity; verify atomic backpressure.
4. Change one source sentence; verify only that derivation is stale.
5. Change the glossary revision; replay affected work without deleting history.
6. Observe partial progress, then compare it with the strongly consistent export.
7. Inject a protected-token failure; verify bounded retries and dead-letter handling.

These exercises demonstrate reliability, transactions, derived data, schema evolution, reprocessing, stream projections, and consistency boundaries from DDIA in a system small enough to understand end to end.
