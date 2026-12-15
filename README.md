# AWS Certification Study Lab

A free, independent, guest-first study app for AWS Certified Cloud Practitioner
(CLF-C02), AWS Certified AI Practitioner (AIF-C01), and AWS Certified AI
Business Strategist (AIB-C01). The app is unaffiliated with Amazon Web Services.

Choose a certification, read lessons, practice with immediate feedback, or take
a timed simulation. The app saves attempts and results for the current browser.
Use **Clear study history** in **About & licenses** to remove that browser's
saved history.
Download a study report from Results to review your practice performance.
During an active session, save a note on any question; saved notes appear with
their question references in the downloaded study report.
Only AWS can issue an official scaled score.

## Run locally

Requires Node.js 24 or later. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The Node process serves
the Vite React app and its same-origin API. SQLite stores guest study history
in the ignored `data/aif-study.db` by default. On macOS, `start-local.command`
can also start the server.

Build the client and serve the production bundle locally with these commands.

```sh
npm run build
npm start
```

For a public-facing build, pass the approved absolute HTTPS page URL to
`PUBLIC_SITE_URL` when running `npm run build`. Vite uses it for canonical and
share metadata. You can omit it for local builds.

## Study content and language

English is the default. Select **Português (Brasil)** from the language
control to switch the interface. The browser remembers your preference.
AIF-C01 and CLF-C02 have PT-BR question resources, including labeled
machine-translation drafts. AIB-C01 lessons have unreviewed PT-BR drafts;
AIB-C01 questions currently fall back to English.

The AIF-C01 and CLF-C02 simulations each use 65 questions and 90 minutes,
including 15 unscored questions. The AIB-C01 simulation follows the beta
format of 85 questions in 170 minutes and scores all questions for practice.

The question banks combine original practice material and attributed
MIT-licensed content from CloudCertPrep and the AIB-C01 community pack.
The AIB-C01 community pack includes 340 questions from
[zghanw/aws-ai-business-strategist](https://github.com/zghanw/aws-ai-business-strategist/tree/233c7725dc9ff2e6e04158337d52632b80afa8f9),
Copyright © 2026 zghanw, under the [MIT License](public/licenses/zghanw-aib-mit.txt).
The SAA-C03 community bank contains 200 questions from [zghanw/aws-solutions-architect-associate](https://github.com/zghanw/aws-solutions-architect-associate/tree/68976650414b8465af0383ef51fc88d5618310ae), Copyright © 2026 zghanw, under the [MIT License](public/licenses/saa-zghanw-mit.txt).
See [content licensing and provenance](docs/CONTENT-LICENSING.md).

## Verify locally

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e
```

The [production operations guide](docs/PRODUCTION.md#release-checks) lists the
full release checks, including Cypress, Python labs, and translation tests.

## Runtime and release scope

See [Architecture](docs/ARCHITECTURE.md) for the Vite SPA, Node API, SQLite
guest storage, and build settings. Local preparation covers source changes and
verification. Deployment, public hosting, and creation, publication, or
configuration of a remote repository require separate authorization. See the
[public launch blockers](docs/PRODUCTION.md#public-launch-blockers) for the
remaining launch decisions.
