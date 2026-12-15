import assert from "node:assert/strict";
import test from "node:test";
import { selectSaaExam, saaAttemptKey, saaPracticeKey } from "../src/domain/saa.ts";
import type { Question } from "../src/types.ts";

test("SAA simulation has 65 unique questions, 50 scored and correct domain weighting", () => {
  const questions = [60,52,48,40].flatMap((count, i) => Array.from({ length: count }, (_, j) => ({ id:`d${i+1}-${j}`, domainId:i+1, scored:true } as Question)));
  const selected = selectSaaExam(questions, () => 0.5);
  assert.equal(selected.length,65);
  assert.equal(new Set(selected.map(q=>q.id)).size,65);
  assert.equal(selected.filter(q=>q.scored).length,50);
  assert.deepEqual([1,2,3,4].map(id=>selected.filter(q=>q.domainId===id&&q.scored).length),[15,13,12,10]);
});
test("SAA saves independently from existing AIF data",()=>{
  assert.notEqual(saaAttemptKey,"awstudy-preview-attempt-v1");
  assert.notEqual(saaPracticeKey,"awstudy-preview-practice-v1");
});

test("SAA answer choices are stable and correct positions are not always first", async () => {
  const { shuffleSaaOptions } = await import("../src/domain/saa.ts");
  const options = Array.from({length: 4}, (_, id) => ({ id: String(id), text: `option ${id}` }));
  const positions = new Set(Array.from({length: 200}, (_, i) => {
    const id = `saa:d${i % 4}-${i}`;
    const first = shuffleSaaOptions(options, id);
    assert.deepEqual(first, shuffleSaaOptions(options, id));
    return first.findIndex(option => option.id === "0");
  }));
  assert.ok(positions.size > 1);
  assert.deepEqual(options.map(option => option.id), ["0", "1", "2", "3"]);
});

test("SAA three-answer questions require all three and instructions are neutral", async () => {
  const d1 = (await import("../../vendor/zghanw/saa-c03/domain1.json", {with:{type:"json"}})).default;
  const d2 = (await import("../../vendor/zghanw/saa-c03/domain2.json", {with:{type:"json"}})).default;
  const { answersEqual } = await import("../src/domain/scoring.ts");
  const { dictionaries } = await import("../src/i18n.ts");
  for (const [data, id] of [[d1, "d1-59"], [d2, "d2-51"]] as const) {
    const q = data.questions.find(item => item.id === id)!;
    assert.equal(q.a.length, 3);
    const question = {type:"multiple_response",correctAnswer:q.a.map(String)} as Question;
    assert.equal(answersEqual(question, q.a.map(String)), true);
    assert.equal(answersEqual(question, q.a.slice(0,2).map(String)), false);
  }
  assert.match(dictionaries.en.selectTwo, /all correct/i);
  assert.match(dictionaries["pt-BR"].selectTwo, /todas/i);
});
