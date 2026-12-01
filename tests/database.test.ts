import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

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
