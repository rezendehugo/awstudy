import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import type { StartAttemptInput } from "../shared/types.ts";

test("attempts persist responses and snapshots through submission", async () => {
  const directory = mkdtempSync(join(tmpdir(), "aif-study-"));
  process.env.AIF_DB_PATH = join(directory, "test.db");
  const database = await import(`../server/database.ts?test=${Date.now()}`);
  database.initializeDatabase();
  const guest = "guest-a";
  const attempt = database.createAttempt({
    mode: "practice",
    domainIds: [1],
    questionCount: 10,
    timed: false,
  }, guest);
  const question = attempt.questions[0];
  assert.ok(question);
  const saved = database.saveResponse(attempt.id, {
    questionId: question.id,
    response: question.type === "matching" ? {} : ["a"],
    confidence: "low",
    flagged: true,
  }, guest);
  assert.equal(saved.questions[0]?.flagged, true);
  assert.equal(saved.questions[0]?.confidence, "low");
  const result = database.submitAttempt(attempt.id, guest);
  assert.equal(result.scoredTotal, 10);
  assert.equal(result.questions.length, 10);
  assert.throws(() => database.getAttempt(attempt.id, "guest-b"), /Attempt not found/);
  assert.equal(database.activeAttempt("guest-b"), null);
  assert.deepEqual(database.recentResults("guest-b"), []);
});

test("retention deletes attempts and dependent rows only after 180 days without activity", async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-retention-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const databasePath = join(directory, "test.db");
  process.env.AIF_DB_PATH = databasePath;
  const database = await import(`../server/database.ts?retention=${Date.now()}`);
  database.initializeDatabase();
  const db = new DatabaseSync(databasePath);
  t.after(() => db.close());

  const start = db.prepare(`
    INSERT INTO attempts(id, guest_id, mode, status, question_count, started_at, submitted_at)
    VALUES (?, ?, 'practice', ?, 1, ?, ?)
  `);
  const old = "2026-06-04T11:59:59.999Z";
  const boundary = "2026-06-04T12:00:00.000Z";
  const recent = "2026-06-05T12:00:00.000Z";
  start.run("stale-empty", "guest-a", "active", old, null);
  start.run("stale-response", "guest-b", "active", old, null);
  start.run("recent-response", "guest-b", "active", old, null);
  start.run("recent-submission", "guest-a", "submitted", old, recent);
  start.run("recent-auto-expiry", "guest-a", "expired", old, recent);
  start.run("at-cutoff", "guest-a", "active", boundary, null);
  start.run("recent-start", "guest-a", "active", recent, null);

  const snapshot = db.prepare("INSERT INTO attempt_questions VALUES (?, 'question', 1, 1, '{}')");
  const response = db.prepare("INSERT INTO responses(attempt_id, question_id, updated_at) VALUES (?, 'question', ?)");
  snapshot.run("stale-response");
  response.run("stale-response", old);
  snapshot.run("recent-response");
  response.run("recent-response", recent);

  const cutoffTime = new Date("2026-12-01T12:00:00.000Z");
  const attemptIds = () => db.prepare("SELECT id FROM attempts ORDER BY id").all().map((row) => row.id);
  database.initializeDatabase();
  assert.ok(attemptIds().includes("stale-empty"), "local startup preserves old history");
  assert.equal(typeof database.deleteInactiveGuestAttempts, "function");
  database.deleteInactiveGuestAttempts(cutoffTime);
  assert.deepEqual(attemptIds(), ["recent-response", "recent-start", "recent-submission"]);
  for (const table of ["attempt_questions", "responses"]) {
    const rows = db.prepare(`SELECT attempt_id FROM ${table}`).all();
    assert.deepEqual(rows.map((row) => row.attempt_id), ["recent-response"]);
  }
});

test("clearing a guest prevents new attempts under its ID across database connections", async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "aif-revoked-guest-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  process.env.AIF_DB_PATH = join(directory, "test.db");
  const database = await import(`../server/database.ts?revocation-writer=${Date.now()}`);
  database.initializeDatabase();
  const input: StartAttemptInput = { mode: "practice", certificationId: "aif-c01", domainIds: [1], questionCount: 10 };
  const clearedGuest = "cleared-guest-hash";
  database.createAttempt(input, clearedGuest);
  database.deleteGuestAttempts(clearedGuest);

  const reopened = await import(`../server/database.ts?revocation-reader=${Date.now()}`);
  assert.throws(() => reopened.createAttempt(input, clearedGuest), /Guest history was cleared/);
  assert.equal(reopened.activeAttempt(clearedGuest), null);
  assert.ok(reopened.createAttempt(input, "unrelated-guest-hash").id);
});
