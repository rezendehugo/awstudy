import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const scannerPath = fileURLToPath(new URL("./scan-secrets.mjs", import.meta.url));
const fakeAccessKey = ["AK", "IA", "0".repeat(16)].join("");

function createRepository(t) {
  const cwd = mkdtempSync(join(tmpdir(), "study-secret-scan-"));
  t.after(() => rmSync(cwd, { force: true, recursive: true }));
  execFileSync("git", ["init", "--quiet", "--template="], { cwd });
  return cwd;
}

function scan(cwd) {
  return spawnSync(process.execPath, [scannerPath], { cwd, encoding: "utf8" });
}

test("secret scanner accepts clean tracked and unignored source", (t) => {
  const cwd = createRepository(t);
  writeFileSync(join(cwd, ".gitignore"), "ignored.env\n");
  writeFileSync(join(cwd, "ignored.env"), fakeAccessKey);
  writeFileSync(join(cwd, "tracked.env"), "APP_MODE=production\nSTRIPE_SECRET_KEY=\n");
  writeFileSync(join(cwd, "notes.md"), "A clean untracked source file\n");
  execFileSync("git", ["add", "tracked.env", ".gitignore"], { cwd });

  const result = scan(cwd);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /no potential secrets found/i);
});

test("secret scanner rejects synthetic credentials without disclosing their values", (t) => {
  const cwd = createRepository(t);
  const fakeServiceRole = "synthetic-only-".repeat(3);
  const fakePrivateKey = ["-----BEGIN", "PRIVATE KEY-----"].join(" ");
  writeFileSync(join(cwd, "fixture.env"), [
    "APP_MODE=production",
    `AWS_ACCESS_KEY_ID=${fakeAccessKey}`,
    `SUPABASE_SERVICE_ROLE_KEY="${fakeServiceRole}"`,
    fakePrivateKey,
  ].join("\n"));

  const result = scan(cwd);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /fixture\.env"?\s*:\s*2.*AWS access key/);
  assert.match(result.stderr, /fixture\.env"?\s*:\s*3.*credential assignment/);
  assert.match(result.stderr, /fixture\.env"?\s*:\s*4.*private key/);
  for (const value of [fakeAccessKey, fakeServiceRole, fakePrivateKey]) {
    assert.ok(!(result.stdout + result.stderr).includes(value));
  }
});

test("secret scanner inspects staged contents separately from the worktree", (t) => {
  const cwd = createRepository(t);
  const filename = join(cwd, "staged.env");
  writeFileSync(filename, fakeAccessKey);
  execFileSync("git", ["add", "staged.env"], { cwd });
  writeFileSync(filename, "APP_MODE=production\n");

  const result = scan(cwd);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /staged\.env"?\s*:\s*1.*AWS access key/);
  assert.ok(!(result.stdout + result.stderr).includes(fakeAccessKey));
});
