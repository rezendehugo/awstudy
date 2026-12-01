# AWS Certification Study Lab

A local, single-user study application for AWS Certified AI Practitioner, AWS Certified Cloud Practitioner, and AWS Certified AI Business Strategist.

## Included

- Certification selector with AIF-C01, CLF-C02, and AIB-C01
- Rich AIF-C01 lessons, generated CLF-C02 outlines, and business-focused AIB-C01 lessons
- 85 original and 340 MIT-licensed AIB-C01 community questions mapped to its four official domains
- 130 built-in AIF-C01 questions
- Pinned CloudCertPrep packs: 419 AIF-C01 and 1,050 CLF-C02 questions
- Custom practice sessions with immediate feedback
- 65-question, 90-minute AIF-C01 and CLF-C02 simulations
- 85-question, 170-minute AIB-C01 beta simulation
- 50 scored and 15 hidden unscored questions per AIF-C01 and CLF-C02 simulation
- SQLite persistence for attempts, responses, timers, and results
- Certification-scoped source-pack controls and attributed JSON export
- Bilingual 12-week Algorithms track connecting mathematics, metrics, failure modes, and AWS capabilities
- Evidence-tiered mappings that distinguish AWS-documented mechanisms from representative algorithm families
- Twelve deterministic, allowlisted Python labs with SQLite progress and run history
- Twelve LeetCode-style Python challenges with starter code, examples, hints, math checks, downloads, and reference solutions
- Flexible Roadmap checklist and answer-key-free AI study-brief export

## Run locally

Requires Node.js 24 or newer.

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:4173`.

English is the default. Learners can select **Português (Brasil)** from the
language control, and the preference is remembered in that browser. The full
learner interface and current AIF-C01 and CLF-C02 question banks have PT-BR
coverage. Generated translations are identified as machine drafts and must not
be described as human-reviewed translations.
AIB-C01 lessons and questions are English-first and currently remain in English
when the Portuguese interface is selected.

The AIB-C01 beta overview lists 85 questions and 170 minutes; the exam guide's
130-minute duration applies to the standard exam. The AIB-C01 simulation follows
the beta format and scores all questions as raw practice because the guide does
not specify the beta's unscored-item count. The report does not estimate an AWS
scaled score.

The AIB-C01 community pack is imported from
[`zghanw/aws-ai-business-strategist`](https://github.com/zghanw/aws-ai-business-strategist)
at commit `233c7725dc9ff2e6e04158337d52632b80afa8f9` under the MIT License,
Copyright © 2026 zghanw. The full notice is available in
`public/licenses/aib-c01-source-attribution.txt` and
`public/licenses/zghanw-aib-mit.txt`.

The committed PT-BR question resources are generated from the pinned public
CloudCertPrep files. `npm run localization:generate-ptbr` sends only that public
question text to Google Translate (`translate.googleapis.com`), caches progress
under the ignored `work/` directory, and writes static JSON resources. It does
not send learner data and the application performs no runtime translation calls.

On macOS, you can also double-click `start-local.command`. Keep its terminal
window open while studying because interactive labs call the local server.

The algorithm labs run with Python's standard library immediately. To create the
pinned NumPy, pandas, scikit-learn, Matplotlib, and CPU PyTorch environment for
extended labs:

```bash
npm run labs:setup
npm run labs:test
```

The local server can execute only registered lab IDs with fixed scripts,
timeouts, environment variables, and output limits. It never accepts arbitrary
commands or filesystem paths from the browser.

For a production build:

```bash
npm run build
npm start
```

The local database is created at `data/aif-study.db`. The directory is ignored
by version control. Original EPUB files are never copied or modified.

## Production foundation

The repository includes a Supabase/PostgreSQL migration with user ownership and
row-level security, Supabase token verification, Google/email authentication
configuration, Stripe Checkout and signed idempotent webhook handling, secure
headers and rate limits, public/private content separation, and Portuguese legal
beta drafts. See `docs/PRODUCTION.md`, `docs/DATA-INVENTORY.md`, `.env.example`,
and the Supabase migration before configuring staging.

Local mode remains the default. Production mode is explicit and fails closed
when required Supabase settings are absent. Real billing is separately gated by
`BILLING_ENABLED` and must remain disabled until the legal, merchant, tax,
refund, backup, and incident-response launch blockers are complete.

## Verification

### Low-memory deployment

Use `deploy/low-memory.env.example` for a 512 MB host. The `core` profile
keeps the study experience available and disables Python algorithm labs. The
`full` profile enables one bounded lab worker and is intended for hosts with
at least 1 GiB RAM. The server exposes `GET /health` with non-sensitive memory
and runtime information.

```bash
npm run lint
npm run typecheck
npm test
npm run labs:test
npm run build
```

Questions are original study material based on public exam objectives. They are
not official, leaked, or memorized AWS exam questions. The results page reports
a raw practice percentage and never fabricates an AWS scaled score.

CloudCertPrep question data is imported from commit
`9367b00d9f5b39676f4ec3413304d91a7dccbbfb` under the MIT License, Copyright
(c) 2026 Alex Santonastaso. CloudCertPrep and this app are not affiliated with
or endorsed by Amazon Web Services.
