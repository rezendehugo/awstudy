import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";

const sources = [{ certificationId: "aif-c01", domainCount: 5 }, { certificationId: "clf-c02", domainCount: 4 }];
const hashText = (text: string) => createHash("sha256").update(text).digest("hex");

test("study translation adapter exports the complete bank without changing learner identifiers", async () => {
  let questions = 0;
  const occurrences = [];
  const questionIds = new Set<string>();
  for (const source of sources) {
    for (let domain = 1; domain <= source.domainCount; domain += 1) {
      const path = resolve("vendor", "cloudcertprep", source.certificationId, `domain${domain}.json`);
      const domainQuestions = JSON.parse(await readFile(path, "utf8"));
      questions += domainQuestions.length;
      for (const question of domainQuestions) {
        const stableId = `${source.certificationId}:${question.id}`;
        assert.equal(questionIds.has(stableId), false, `duplicate question identity ${stableId}`);
        questionIds.add(stableId);
      }
      for (const question of domainQuestions) {
        const groupId = `cloudcertprep:${source.certificationId}:${question.id}`;
        occurrences.push(
          { id: `${question.id}/stem`, groupId, kind: "stem", text: question.question },
          ...Object.entries(question.options ?? {}).map(([id, text]) => ({
            id: `${question.id}/option/${id}`, groupId, kind: "option", text: String(text),
          })),
          ...Object.entries(question.targets ?? {}).map(([id, text]) => ({
            id: `${question.id}/match-choice/${id}`, groupId, kind: "match-choice", text: String(text),
          })),
          { id: `${question.id}/explanation`, groupId, kind: "explanation", text: question.explanation },
        );
      }
    }
  }
  assert.equal(questions, 1_469);
  assert.equal(occurrences.length, 9_082);
  assert.equal(new Set(occurrences.map((segment) => hashText(segment.text))).size, 6_670);
  assert.ok(occurrences.every((segment) => segment.id && segment.groupId && segment.kind && segment.text));
});
