import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

const readRepositoryFile = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("quality workflow audits the full lockfile before dependency installation", () => {
  const manifest = JSON.parse(readRepositoryFile("package.json"));
  const audit = manifest.scripts["audit:dependencies"];
  assert.match(audit, /(?:^|\s)--include=dev(?:\s|$)/);
  assert.match(audit, /(?:^|\s)--package-lock-only(?:\s|$)/);
  const steps = readRepositoryFile(".github/workflows/quality.yml").split("\n").map((line) => line.trim());
  const auditStep = steps.indexOf("- run: npm run audit:dependencies");
  const installStep = steps.findIndex((step) => step.startsWith("- run: npm ci"));
  assert.ok(auditStep >= 0 && auditStep < installStep);
});

test("translation release checks fail without leaking grep error paths", async (t) => {
  const workflow = readRepositoryFile(".github/workflows/translation-engine.yml");
  const shell = workflow.split("        run: |\n").at(-1).split("\n").map((line) => line.slice(10)).join("\n");
  const diagnostics = [
    "Translation credential scan could not complete.",
    "Translation service-reference scan could not complete.",
  ];
  for (const [index, diagnostic] of diagnostics.entries()) {
    const failedScan = index + 1;
    await t.test(`grep error in scan ${failedScan}`, () => {
      const syntheticPath = ["opaque", "filename", "synthetic"].join("-");
      const result = spawnSync("bash", ["-e", "-o", "pipefail", "-c", `
        scans=0
        grep() {
          if [ "$1" = "-qi" ]; then return 0; fi
          scans=$((scans + 1))
          if [ "$scans" -ne "${failedScan}" ]; then return 1; fi
          printf 'grep: %s: Permission denied\\n' "${syntheticPath}" >&2
          return 2
        }
        ${shell}
      `], { cwd: new URL("..", import.meta.url), encoding: "utf8" });
      assert.ifError(result.error);
      assert.equal(result.status, 2);
      assert.equal(result.stdout, "");
      assert.equal(result.stderr.trim(), diagnostic);
      assert.equal((result.stdout + result.stderr).includes(syntheticPath), false);
    });
  }
});
