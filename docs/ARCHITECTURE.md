# Study Lab runtime

## Request flow

The React single-page app starts at [`index.html`](../index.html) and mounts
through [`src/main.tsx`](../src/main.tsx). The browser uses same-origin
requests from [`src/api.ts`](../src/api.ts) to load certification content,
start and resume attempts, save and check answers, submit sessions, load
results, and clear guest history.

[`server/index.ts`](../server/index.ts) runs the Node HTTP server. It handles
`/api/*` and `/health` before serving the client. In development, the same
process serves the client through Vite middleware. With
`NODE_ENV=production`, it serves `dist/` and uses `dist/index.html` as the
SPA fallback. The complete study experience needs the Node API and a writable
SQLite database, so serving the client bundle on its own cannot support guest
study sessions.

[`server/database.ts`](../server/database.ts) uses Node's built-in
`node:sqlite` with write-ahead logging. It initializes the schema and study
content on startup and stores question snapshots, attempts, and responses
used to compute results. The server scopes guest history to a hash of an
opaque browser cookie. Clearing history removes the guest's live attempts,
expires the cookie, and records a revocation marker. Browser local storage
holds interface preferences such as language and focus mode. See the
[guest data inventory](DATA-INVENTORY.md) for retention and backup behavior.

## Local commands and configuration

Use Node.js 24 or later and run these commands from the repository root.

| Command | What it does |
| --- | --- |
| `npm ci` | Install the locked project dependencies. |
| `npm run dev` | Start Node with Vite middleware at `http://127.0.0.1:4173` by default. |
| `npm run build` | Typecheck and build the client into `dist/`. |
| `npm start` | Serve `dist/` and the API on the same local address. |
| `npm run lint`, `npm run typecheck`, `npm test` | Check lint, TypeScript types, and the unit suite. |

Set `AIF_DB_PATH` to choose another SQLite path. The default is
`data/aif-study.db` relative to the working directory. `HOST` and `PORT`
control where Node listens. `APP_MODE=local` is the default, including when
`npm start` serves the compiled bundle. The guest beta uses SQLite with
accounts, OAuth, and billing disabled.

`PUBLIC_SITE_URL` is an optional **build-time** environment variable for the
public page. Use an absolute HTTPS URL without credentials, a query, or a
fragment. Vite writes it into the canonical and Open Graph page URL and uses
it to resolve the Open Graph and Twitter image URLs. Without the variable,
the build uses a root-relative image URL and omits the canonical and Open
Graph page URL. Set it in the build environment, for example
`PUBLIC_SITE_URL=https://study.example.com/ npm run build`. This setting
affects metadata only. `APP_ORIGIN` is the **runtime** origin used for API
origin checks.

## Runtime scope

The Vite build starts from the root `index.html`. The `dev` and `start`
scripts in `package.json` run `server/index.ts`. Application imports, the
TypeScript project, and the quality workflows use these entry points.
The unreferenced Next starter, vinext Worker, and Sites Vite build plugin were
removed after checking those entry points and workflows. The Sites metadata
in `.openai/hosting.json` and the opt-in D1 examples in `examples/d1/`
are separate from the study runtime.

The planned public beta runs on one Node host behind an HTTPS proxy with
persistent SQLite storage. The [production operations guide](PRODUCTION.md)
covers staging, backups, rollback, and launch requirements. Local preparation
covers source changes and verification. Deployment, hosting changes, and
remote repository creation, configuration, or publication require separate
authorization.
