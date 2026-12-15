import assert from "node:assert/strict";
import test from "node:test";
import { SAA_CONTENT } from "../server/saa-content.ts";

test("SAA lessons cover four sourced domains with meaningful study material", () => {
  assert.deepEqual(SAA_CONTENT.map((x) => x.domainId), [1, 2, 3, 4]);
  for (const section of SAA_CONTENT) {
    assert.equal(section.certificationId, "saa-c03");
    assert.ok(section.topics.length >= 3);
    assert.ok(section.theory.length >= 1);
    assert.ok(section.theory.every((lesson) => lesson.paragraphs.length && lesson.keyPoints.length && lesson.examFocus));
    assert.ok(section.sources.every((url) => url.startsWith("https://docs.aws.amazon.com/")));
    assert.ok(section.recall.length && section.traps.length);
  }
});
