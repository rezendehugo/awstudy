import assert from "node:assert/strict";
import test from "node:test";
import { ALGORITHM_MODULES, validateAlgorithmCatalog } from "../server/algorithm-catalog.ts";
import { runAlgorithmLab } from "../server/lab-runner.ts";
import { ALGORITHM_CHALLENGES } from "../server/algorithm-challenges.ts";

test("algorithm catalog is bilingual, sourced, complete and evidence-tiered",()=>{
  assert.doesNotThrow(()=>validateAlgorithmCatalog());
  assert.deepEqual(ALGORITHM_MODULES.map(item=>item.week),[1,2,3,4,5,6,7,8,9,10,11,12]);
  assert.equal(new Set(ALGORITHM_MODULES.map(item=>item.id)).size,12);
  for(const module of ALGORITHM_MODULES){assert.ok(module.title.en&&module.title["pt-BR"]);assert.ok(module.labs.length>0&&module.metrics.length>0);for(const mapping of module.mappings)assert.ok(["aws-documented","architecture-level","representative-family"].includes(mapping.evidence));}
});
test("every roadmap module has one code and math challenge",()=>{assert.equal(ALGORITHM_CHALLENGES.length,12);assert.deepEqual(new Set(ALGORITHM_CHALLENGES.map(item=>item.moduleId)),new Set(ALGORITHM_MODULES.map(item=>item.id)));for(const item of ALGORITHM_CHALLENGES){assert.ok(item.starterCode.includes("def "));assert.ok(item.referenceSolution.includes("def "));assert.ok(Number.isFinite(item.expectedAnswer));}});
test("allowlisted lab returns deterministic structured evidence",async()=>{const run=await runAlgorithmLab("math-foundations","linear-regression");assert.equal(run.status,"passed");assert.equal(run.seed,42);assert.ok(run.metrics.final_mse!==undefined);assert.ok(run.assertions.every(item=>item.passed));});
test("lab runner rejects unregistered combinations",async()=>{await assert.rejects(()=>runAlgorithmLab("classification","linear-regression"),/not registered/);});
