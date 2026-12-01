import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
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

test("startup removes inactive study history only in production", { timeout: 15_000 }, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-retention-startup-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const databasePath = join(directory, "test.db");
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
