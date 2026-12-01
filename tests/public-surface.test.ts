import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

test("public server does not retain raw-bank or management routes", () => {
  const server = readFileSync(resolve("server/index.ts"), "utf8");
  for (const route of ["/api/bank/export", "/api/bank/import", "/api/packs/", "/api/roadmap", "/api/catalog"]) {
    assert.doesNotMatch(server, new RegExp(route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

test("learner client has a safe personal report but no question-bank download", () => {
  const results = readFileSync(resolve("src/components/ResultsView.tsx"), "utf8");
  const app = readFileSync(resolve("src/App.tsx"), "utf8");
  assert.match(results, /Download study report/);
  assert.doesNotMatch(results, /Export AI study brief|Export JSON|buildResultJson/);
  assert.doesNotMatch(app, /BankView|CoverageView|AlgorithmsView|RoadmapView|LegalView/);
  assert.match(readFileSync(resolve("public/licenses/cloudcertprep-mit.txt"), "utf8"), /MIT License/);
});
