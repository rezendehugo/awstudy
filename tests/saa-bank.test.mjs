import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('SAA vendor data contains 200 validated source questions and provenance', () => {
  const ids = new Set();
  for (const [index, count] of [60, 52, 48, 40].entries()) {
    const data = JSON.parse(readFileSync(`vendor/zghanw/saa-c03/domain${index + 1}.json`, 'utf8'));
    assert.equal(data.commit, '68976650414b8465af0383ef51fc88d5618310ae');
    assert.equal(data.questions.length, count);
    for (const q of data.questions) {
      assert.equal(q.d, index + 1);
      assert.ok(!ids.has(q.id)); ids.add(q.id);
      assert.equal(q.o.length, q.r.length);
      assert.ok(q.a.length && q.a.every(n => Number.isInteger(n) && n >= 0 && n < q.o.length));
    }
  }
  assert.equal(ids.size, 200);
});

test('SAA adapter preserves three-answer questions and per-option explanations', async () => {
  const { SAA_COMMUNITY_QUESTIONS } = await import('../server/saa-community-questions.ts');
  const question = SAA_COMMUNITY_QUESTIONS.find(q => q.id === 'zghanw:saa-c03:d1-59');
  assert.ok(question);
  assert.equal(question.type, 'multiple_response');
  assert.equal(question.correctAnswer.length, 3);
  assert.equal(question.options.length, 5);
  assert.equal(Object.keys(question.distractorExplanations).length, 2);
  assert.equal(question.provenance.commitSha, '68976650414b8465af0383ef51fc88d5618310ae');
});
