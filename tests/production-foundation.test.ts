import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { request as httpRequest, type IncomingMessage } from "node:http";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test, { type TestContext } from "node:test";
import { applySecurityHeaders, enforceOrigin, enforceRateLimit } from "../server/security.ts";
import { guestSession } from "../server/guest-session.ts";

function validateGuestProductionConfig(appOrigin?: string) {
  const configUrl = new URL("../server/config.ts", import.meta.url).href;
  const result = spawnSync(process.execPath, [
    "--input-type=module",
    "--eval",
    `import { assertProductionConfig } from ${JSON.stringify(configUrl)}; assertProductionConfig();`,
  ], {
    env: {
      NODE_ENV: "production",
      APP_MODE: "production",
      BILLING_ENABLED: "false",
      ...(appOrigin === undefined ? {} : { APP_ORIGIN: appOrigin }),
    },
    encoding: "utf8",
  });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return result;
}

test("guest production accepts an HTTPS origin without account or billing credentials", () => {
  const result = validateGuestProductionConfig("https://study.example:8443");
  assert.equal(result.status, 0, result.stderr);
});

test("guest production requires an explicit APP_ORIGIN", () => {
  const result = validateGuestProductionConfig();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Production configuration is incomplete: APP_ORIGIN\r?\n/);
});

test("guest production rejects an HTTP APP_ORIGIN", () => {
  const result = validateGuestProductionConfig("http://study.example");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /APP_ORIGIN must be a valid HTTPS origin/);
});

test("guest production rejects an HTTPS URL with a path", () => {
  const result = validateGuestProductionConfig("https://study.example/practice");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /APP_ORIGIN must be a valid HTTPS origin/);
});

test("production migration enables ownership and row-level security", () => {
  const sql = readFileSync(resolve("supabase/migrations/202608030001_production_foundation.sql"), "utf8");
  for (const table of ["profiles", "subscriptions", "attempts", "attempt_questions", "responses", "progress", "audit_events"]) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`, "i"));
  }
  assert.match(sql, /attempts_owner_all/);
  assert.match(sql, /user_id = auth\.uid\(\)/);
  assert.match(sql, /revoke all on public\.questions/);
});

test("security headers deny framing and restrict browser capabilities", () => {
  const headers = new Map<string, string>();
  const response = { setHeader: (name: string, value: string) => headers.set(name, value) };
  applySecurityHeaders(response as never, true);
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.match(headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
  assert.equal(headers.get("cache-control"), "private, no-store");
});

test("rate limiter rejects requests beyond a bounded window", () => {
  const request = { socket: { remoteAddress: "test-production-client" } };
  enforceRateLimit(request as never, "test", 1, 60_000);
  assert.throws(() => enforceRateLimit(request as never, "test", 1, 60_000), /Too many requests/);
});

function useRateLimit(remoteAddress: string, bucket: string, forwarded?: string, limit = 1) {
  const headers = forwarded ? { "x-forwarded-for": forwarded } : {};
  enforceRateLimit({ socket: { remoteAddress }, headers } as IncomingMessage, bucket, limit, 60_000);
}

test("rate limiting uses the socket peer for direct requests", () => {
  useRateLimit("192.0.2.1", "direct", "198.51.100.1");
  assert.throws(() => useRateLimit("192.0.2.1", "direct", "198.51.100.2"), /Too many requests/);
  useRateLimit("192.0.2.2", "direct", "198.51.100.1");
});

test("rate limiting uses the client address supplied by the loopback proxy", () => {
  useRateLimit("127.0.0.1", "proxy", "198.51.100.1, 192.0.2.1");
  assert.throws(() => useRateLimit("127.0.0.1", "proxy", "198.51.100.2, 192.0.2.1"), /Too many requests/);
  useRateLimit("127.0.0.1", "proxy", "198.51.100.1, 192.0.2.2");
});

test("rate limiting admits fresh clients at capacity while bounding tracked windows", (t) => {
  let now = Date.now() + 3_600_000;
  t.mock.method(Date, "now", () => now);
  const visit = (client: string, limit = 1) => useRateLimit(client, "capacity", undefined, limit);
  const earliestExpiry = "2001:db8::1";
  const oldestUse = "2001:db8::2";
  visit(earliestExpiry, 2);
  now += 1;
  visit(oldestUse);
  for (let index = 0; index < 4094; index += 1) {
    visit(`2001:db8:1::${index.toString(16)}`);
  }
  visit(earliestExpiry, 2);

  now += 59_999;
  visit("2001:db8::3");
  assert.throws(() => visit(oldestUse), /Too many requests/);

  visit("2001:db8::4");
  assert.throws(() => visit("2001:db8::4"), /Too many requests/);
  assert.throws(() => visit("2001:db8::3"), /Too many requests/);
  visit(oldestUse);
});

test("guest sessions are secure and origin checks protect mutations", () => {
  const headers = new Map<string, string>();
  const session = guestSession({ headers: {} } as never);
  session.renewCookie({ setHeader: (name: string, value: string) => headers.set(name, value) } as never);
  assert.ok(session.id.length > 30);
  assert.match(headers.get("set-cookie") ?? "", /HttpOnly; Secure; SameSite=Lax/);
  assert.throws(() => enforceOrigin({ method: "POST", headers: { origin: "https://untrusted.example" } } as never), /origin is not allowed/i);
});

test("guest activity renews a valid cookie with the same opaque token", () => {
  const token = "d".repeat(43);
  const headers = new Map<string, string>();
  const session = guestSession({ headers: { cookie: `cloud_cert_lab_guest=${token}` } } as never);
  session.renewCookie({ setHeader: (name: string, value: string) => headers.set(name, value) } as never);

  assert.equal(session.id, createHash("sha256").update(token).digest("base64url"));
  assert.equal(headers.get("set-cookie"), `cloud_cert_lab_guest=${token}; Max-Age=15552000; Path=/; HttpOnly; Secure; SameSite=Lax`);
});

const guestAppOrigin = "https://study.example";

async function startGuestServer(t: TestContext, databasePath: string, mode = "production") {
  const portProbe = createServer();
  portProbe.listen(0, "127.0.0.1");
  await once(portProbe, "listening");
  const address = portProbe.address();
  assert.ok(address && typeof address !== "string");
  await new Promise<void>((resolve, reject) => portProbe.close((error) => error ? reject(error) : resolve()));

  const child = spawn(process.execPath, ["--experimental-strip-types", "server/index.ts"], {
    env: {
      NODE_ENV: "production",
      APP_MODE: mode,
      APP_ORIGIN: guestAppOrigin,
      BILLING_ENABLED: "false",
      AIF_DB_PATH: databasePath,
      HOST: "127.0.0.1",
      PORT: String(address.port),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const exited = once(child, "exit");
  t.after(async () => {
    child.kill();
    await exited;
  });
  let stderr = "";
  child.stderr.setEncoding("utf8").on("data", (chunk) => { stderr += chunk; });
  await Promise.race([
    once(child.stdout, "data"),
    exited.then(() => { throw new Error(stderr || "Guest production server exited before listening"); }),
  ]);

  const origin = `http://127.0.0.1:${address.port}`;
  return { origin, request: (path: string, init?: RequestInit) => fetch(origin + path, init) };
}

test("question note API enforces guest ownership and input limits", { timeout: 15_000 }, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-guest-notes-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const { request } = await startGuestServer(t, join(directory, "test.db"));
  const cookie = `cloud_cert_lab_guest=${"n".repeat(43)}`;
  const headers = { cookie, origin: guestAppOrigin, "content-type": "application/json" };
  const response = await request("/api/attempts", { method: "POST", headers, body: JSON.stringify({ mode: "practice", certificationId: "aif-c01", domainIds: [1], questionCount: 10 }) });
  const attempt = await response.json();
  const questionId = attempt.questions[0].id;
  const save = (note: unknown, requestHeaders = headers) => request(`/api/attempts/${attempt.id}/note`, { method: "PUT", headers: requestHeaders, body: JSON.stringify({ questionId, note }) });
  assert.equal((await save("Review this concept")).status, 200);
  assert.equal((await save("x".repeat(5001))).status, 400);
  assert.equal((await save({})).status, 400);
  assert.equal((await save("other", { ...headers, cookie: `cloud_cert_lab_guest=${"m".repeat(43)}` })).status, 404);
  assert.equal((await save("other", { ...headers, origin: "https://untrusted.example" })).status, 400);
  assert.equal((await (await request(`/api/attempts/${attempt.id}`, { headers: { cookie } })).json()).questions[0].note, "Review this concept");
  assert.equal((await request("/api/guest-data", { method: "DELETE", headers })).status, 200);
  assert.equal((await request(`/api/attempts/${attempt.id}`, { headers: { cookie } })).status, 404);
});

test("the health endpoint exposes only readiness for GET and HEAD", { timeout: 15_000 }, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-health-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const { request } = await startGuestServer(t, join(directory, "test.db"));
  const ready = await request("/health");
  assert.equal(ready.status, 200);
  assert.equal(ready.headers.get("set-cookie"), null);
  assert.deepEqual(await ready.json(), { status: "ok" });

  const head = await request("/health", { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get("content-type"), ready.headers.get("content-type"));
  assert.equal(head.headers.get("set-cookie"), null);
  assert.equal(await head.text(), "");
});

function runDatabaseMaintenance(databasePath: string) {
  const result = spawnSync(process.execPath, ["scripts/maintain-db.mjs"], {
    env: { AIF_DB_PATH: databasePath },
    encoding: "utf8",
  });
  assert.ifError(result.error);
  return result;
}

function initializeStudyDatabase(databasePath: string) {
  const databaseUrl = new URL("../server/database.ts", import.meta.url).href;
  const setup = spawnSync(process.execPath, [
    "--input-type=module",
    "--eval",
    `import { initializeDatabase } from ${JSON.stringify(databaseUrl)}; initializeDatabase();`,
  ], {
    env: { AIF_DB_PATH: databasePath, APP_MODE: "local" },
    encoding: "utf8",
  });
  assert.ifError(setup.error);
  assert.equal(setup.status, 0, setup.stderr);
}

test("database maintenance rejects a missing source without creating backup files", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-backup-missing-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const result = runDatabaseMaintenance(join(directory, "missing.db"));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Database file does not exist/);
  assert.deepEqual(readdirSync(directory), []);
});

test("database maintenance does not publish a backup when the WAL checkpoint is blocked", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-backup-busy-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const databasePath = join(directory, "test.db");
  const writer = new DatabaseSync(databasePath);
  const reader = new DatabaseSync(databasePath);
  t.after(() => { reader.close(); writer.close(); });
  writer.exec("PRAGMA journal_mode = WAL; CREATE TABLE items(value); INSERT INTO items VALUES ('first');");
  reader.exec("BEGIN; SELECT * FROM items;");
  writer.exec("INSERT INTO items VALUES ('second');");

  const result = runDatabaseMaintenance(databasePath);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /WAL checkpoint could not complete/);
  assert.ok(readdirSync(directory).every((name) => !name.endsWith(".backup")));
});

test("database maintenance produces a private standalone backup of an initialized study database with no attempts", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-backup-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const databasePath = join(directory, "test.db");
  initializeStudyDatabase(databasePath);
  chmodSync(databasePath, 0o644);

  const result = runDatabaseMaintenance(databasePath);
  assert.equal(result.status, 0, result.stderr);
  const { backupPath } = JSON.parse(result.stdout);
  assert.equal(statSync(backupPath).mode & 0o777, 0o600);
  const restored = new DatabaseSync(backupPath, { readOnly: true });
  t.after(() => restored.close());
  assert.equal(restored.prepare("PRAGMA integrity_check").get()?.integrity_check, "ok");
  assert.equal(restored.prepare("SELECT COUNT(*) AS count FROM attempts").get()?.count, 0);
  assert.ok(restored.prepare("SELECT 1 FROM questions LIMIT 1").get());
});

test("database maintenance publishes only backups with the study attempts schema", async (t) => {
  const fixtures = [
    { name: "empty database", sql: "" },
    { name: "unrelated database", sql: "CREATE TABLE inventory(item TEXT)" },
    { name: "unrelated attempts table", sql: "CREATE TABLE attempts(description TEXT)" },
    {
      name: "shallow attempts table without the startup index columns",
      sql: "CREATE TABLE attempts(id TEXT PRIMARY KEY, guest_id TEXT NOT NULL, started_at TEXT NOT NULL)",
    },
    {
      name: "attempts table without the production retention timestamp",
      sql: `CREATE TABLE attempts(
        id TEXT PRIMARY KEY, guest_id TEXT NOT NULL, certification_id TEXT NOT NULL,
        mode TEXT NOT NULL, status TEXT NOT NULL, question_count INTEGER NOT NULL,
        duration_seconds INTEGER, started_at TEXT NOT NULL, deadline_at TEXT,
        source_pack_version TEXT NOT NULL
      )`,
    },
    {
      name: "attempts table without a primary key for downstream references",
      sql: `CREATE TABLE attempts(
        id TEXT, guest_id TEXT NOT NULL, certification_id TEXT NOT NULL,
        mode TEXT NOT NULL, status TEXT NOT NULL, question_count INTEGER NOT NULL,
        duration_seconds INTEGER, started_at TEXT NOT NULL, deadline_at TEXT,
        submitted_at TEXT, source_pack_version TEXT NOT NULL
      )`,
    },
  ];
  for (const { name, sql } of fixtures) {
    await t.test(name, (t) => {
      const directory = mkdtempSync(join(tmpdir(), "aif-backup-incorrect-"));
      t.after(() => rmSync(directory, { recursive: true, force: true }));
      const databasePath = join(directory, "test.db");
      const source = new DatabaseSync(databasePath);
      source.exec(sql);
      source.close();

      const result = runDatabaseMaintenance(databasePath);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /SQLite backup is missing the study attempts schema/);
      assert.deepEqual(readdirSync(directory), ["test.db"]);
    });
  }
});

test("startup removes inactive study history only in production", { timeout: 15_000 }, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-retention-startup-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const databasePath = join(directory, "test.db");
  initializeStudyDatabase(databasePath);
  const db = new DatabaseSync(databasePath);
  t.after(() => db.close());
  db.exec(`
    INSERT INTO attempts(id, guest_id, mode, status, question_count, started_at)
    VALUES ('inactive', 'guest', 'practice', 'active', 0, '2000-01-01T00:00:00.000Z')
  `);
  await startGuestServer(t, databasePath, "local");
  const count = () => db.prepare("SELECT COUNT(*) AS count FROM attempts").get()?.count;
  assert.equal(count(), 1);
  await startGuestServer(t, databasePath);
  assert.equal(count(), 0);
});

test("DELETE /api/guest-data expires the cookie and deletes only the current guest's data", { timeout: 15_000 }, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-guest-route-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const { request } = await startGuestServer(t, join(directory, "test.db"));
  const create = async (cookie: string) => {
    const response = await request("/api/attempts", {
      method: "POST",
      headers: { cookie, origin: guestAppOrigin, "content-type": "application/json" },
      body: JSON.stringify({ mode: "practice", certificationId: "aif-c01", domainIds: [1], questionCount: 10, timed: false }),
    });
    assert.equal(response.status, 201);
    return (await response.json()).id as string;
  };

  const current = `cloud_cert_lab_guest=${"a".repeat(43)}`;
  const otherToken = "b".repeat(43);
  const other = `cloud_cert_lab_guest=${otherToken}`;
  const otherId = createHash("sha256").update(otherToken).digest("base64url");
  const first = await create(current);
  const second = await create(current);
  const unrelated = await create(other);

  const rejected = await request("/api/guest-data", {
    method: "DELETE",
    headers: { cookie: current, origin: "https://untrusted.example" },
  });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.headers.get("set-cookie"), null);
  assert.equal((await request(`/api/attempts/${first}`, { headers: { cookie: current } })).status, 200);

  const withoutCookie = await request(`/api/guest-data?guestId=${otherId}`, {
    method: "DELETE",
    headers: { origin: guestAppOrigin, "content-type": "application/json" },
    body: JSON.stringify({ guestId: otherId }),
  });
  assert.equal(withoutCookie.status, 200);
  assert.equal(withoutCookie.headers.get("set-cookie"), "cloud_cert_lab_guest=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax");

  const deleted = await request("/api/guest-data", {
    method: "DELETE",
    headers: { cookie: current, origin: guestAppOrigin },
  });
  assert.equal(deleted.status, 200);
  assert.deepEqual(await deleted.json(), { ok: true });
  assert.equal(deleted.headers.get("set-cookie"), "cloud_cert_lab_guest=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax");

  for (const id of [first, second]) {
    const stale = await request(`/api/attempts/${id}`, { headers: { cookie: current } });
    assert.equal(stale.status, 404);
    assert.equal(stale.headers.get("set-cookie"), null);
  }
  assert.equal((await request(`/api/attempts/${unrelated}`, { headers: { cookie: other } })).status, 200);
});

test("failed guest-data deletion keeps the cookie and returns a generic error", { timeout: 15_000 }, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-guest-route-error-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const databasePath = join(directory, "test.db");
  const { request } = await startGuestServer(t, databasePath);
  const cookie = `cloud_cert_lab_guest=${"c".repeat(43)}`;
  const headers = { cookie, origin: guestAppOrigin, "content-type": "application/json" };
  const attempt = await request("/api/attempts", {
    method: "POST",
    headers,
    body: JSON.stringify({ mode: "practice", certificationId: "aif-c01", domainIds: [1], questionCount: 10 }),
  });
  assert.equal(attempt.status, 201);

  const db = new DatabaseSync(databasePath);
  t.after(() => db.close());
  db.exec(`
    CREATE TRIGGER reject_test_deletion BEFORE DELETE ON attempts
    BEGIN SELECT RAISE(ABORT, 'internal write diagnostic'); END
  `);

  const failed = await request("/api/guest-data", { method: "DELETE", headers });
  assert.equal(failed.status, 500);
  assert.equal(failed.headers.get("set-cookie"), null);
  assert.deepEqual(await failed.json(), { error: "Unexpected server error" });
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM attempts").get()?.count, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM guest_revocations").get()?.count, 0);
});

test("an attempt upload overlapping deletion cannot recreate history or clobber a new guest cookie", { timeout: 15_000 }, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-guest-race-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const databasePath = join(directory, "test.db");
  const { origin, request } = await startGuestServer(t, databasePath);
  const cookie = `cloud_cert_lab_guest=${"e".repeat(43)}`;
  const headers = { cookie, origin: guestAppOrigin, "content-type": "application/json" };
  const payload = JSON.stringify({ mode: "practice", certificationId: "aif-c01", domainIds: [1], questionCount: 10 });
  const upload = httpRequest(origin + "/api/attempts", {
    method: "POST",
    headers: { ...headers, expect: "100-continue", "content-length": Buffer.byteLength(payload) },
  });
  t.after(() => { upload.destroy(); });
  const waiting = once(upload, "continue");
  const response = once(upload, "response");
  upload.flushHeaders();
  await waiting;

  const deleted = await request("/api/guest-data", { method: "DELETE", headers });
  assert.equal(deleted.status, 200);
  assert.match(deleted.headers.get("set-cookie") ?? "", /Max-Age=0/);
  const fresh = await request("/api/attempts", { method: "POST", headers: { ...headers, cookie: "" }, body: payload });
  assert.equal(fresh.status, 201);
  const newCookie = fresh.headers.get("set-cookie");
  assert.match(newCookie ?? "", /Max-Age=15552000/);
  const newCookiePair = newCookie?.split(";")[0];
  assert.ok(newCookiePair && newCookiePair !== cookie);
  const freshAttempt = await fresh.json();

  upload.end(payload);
  const [late] = await response as [IncomingMessage];
  late.resume();
  assert.equal(late.statusCode, 409);
  assert.equal(late.headers["set-cookie"], undefined);

  const db = new DatabaseSync(databasePath);
  t.after(() => db.close());
  assert.deepEqual(db.prepare("SELECT id FROM attempts").all().map((row) => row.id), [freshAttempt.id]);
  const resumed = await request(`/api/attempts/${freshAttempt.id}`, { headers: { cookie: newCookiePair } });
  assert.equal(resumed.status, 200);
});

test("the API returns safe validation messages and conceals unexpected database failures", { timeout: 15_000 }, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-api-error-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const databasePath = join(directory, "test.db");
  const { request } = await startGuestServer(t, databasePath);
  const headers = { origin: guestAppOrigin, "content-type": "application/json" };
  const invalid = await request("/api/attempts", {
    method: "POST", headers, body: JSON.stringify({ mode: "practice", certificationId: "invalid" }),
  });
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: "Unsupported certification" });
  const malformed = await request("/api/attempts/%zz");
  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), { error: "Invalid attempt ID" });

  const db = new DatabaseSync(databasePath);
  t.after(() => db.close());
  db.exec(`
    CREATE TRIGGER reject_test_creation BEFORE INSERT ON attempts
    BEGIN SELECT RAISE(ABORT, 'Attempt not found: internal write diagnostic'); END
  `);

  const failed = await request("/api/attempts", {
    method: "POST",
    headers,
    body: JSON.stringify({ mode: "practice", certificationId: "aif-c01", domainIds: [1], questionCount: 10 }),
  });
  assert.equal(failed.status, 500);
  assert.deepEqual(await failed.json(), { error: "Unexpected server error" });
});

test("attempt settings reject object coercion and accept numeric strings", { timeout: 15_000 }, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-attempt-numeric-settings-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const { request } = await startGuestServer(t, join(directory, "test.db"));
  const headers = { origin: guestAppOrigin, "content-type": "application/json" };
  const valid = { mode: "practice", certificationId: "aif-c01", domainIds: ["1"], questionCount: "10", timed: true, durationMinutes: "15" };
  const start = (settings: unknown) => request("/api/attempts", { method: "POST", headers, body: JSON.stringify(settings) });
  const malformed = { toString: 0, valueOf: 0 };
  const cases = [
    { field: "questionCount", value: malformed, message: "Practice question count must be between 10 and 65" },
    { field: "domainIds", value: [malformed], message: "Unsupported domain selection" },
    { field: "durationMinutes", value: malformed, message: "Duration must be between 1 and 180 minutes" },
  ];
  for (const { field, value, message } of cases) {
    await t.test(field, async () => {
      const invalid = await start({ ...valid, [field]: value });
      assert.equal(invalid.status, 400);
      assert.deepEqual(await invalid.json(), { error: message });
    });
  }
  const accepted = await start(valid);
  assert.equal(accepted.status, 201);
  const attempt = await accepted.json();
  assert.equal(attempt.questionCount, 10);
  assert.equal(attempt.durationSeconds, 900);
});
