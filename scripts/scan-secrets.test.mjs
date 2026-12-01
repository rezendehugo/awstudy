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
  writeFileSync(join(cwd, "references.js"), [
    "const githubToken = process.env.GITHUB_TOKEN;",
    "process.env.CLAB_TRANSLATION_API_TOKEN = runtimeValue;",
    'const config = { GITHUB_TOKEN: "${GITHUB_TOKEN}" };',
    "const openaiApiKey =",
    '  "${OPENAI_API_KEY}";',
  ].join("\n"));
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
  assert.match(result.stderr, /file #\d+:2: AWS access key/);
  assert.match(result.stderr, /file #\d+:3: credential assignment/);
  assert.match(result.stderr, /file #\d+:4: PEM private key/);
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
  assert.match(result.stderr, /file #\d+:1: AWS access key ID \(staged\)/);
  assert.ok(!(result.stdout + result.stderr).includes(fakeAccessKey));
});

test("secret scanner detects opaque credentials in JS, JSON, YAML and translation settings", async (t) => {
  const secret = ["opaque", "synthetic", "no-service"].join("-");
  const fixtures = [
    ["declaration.js", `const stripeSecretKey = "${secret}";`],
    ["dot.js", `process.env.SUPABASE_SERVICE_ROLE_KEY = '${secret}';`],
    ["bracket.js", `process.env["GITHUB_TOKEN"] = "${secret}";`],
    ["object.json", `{"AWS_SECRET_ACCESS_KEY": "${secret}"}`],
    ["quoted.yml", `  OPENAI_API_KEY: "${secret}"`],
    ["plain.yml", `  SUPABASE_ANON_KEY: ${secret} # comment`],
    ["settings.env", `CLAB_TRANSLATION_API_TOKEN=${secret}`],
  ];
  for (const [filename, contents] of fixtures) {
    await t.test(filename, (t) => {
      const cwd = createRepository(t);
      writeFileSync(join(cwd, filename), contents);
      const result = scan(cwd);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /credential assignment/);
      assert.equal((result.stdout + result.stderr).includes(secret), false);
    });
  }
});

test("secret scanner redacts filenames even when multiple values match on one line", (t) => {
  const cwd = createRepository(t);
  const secretInFilename = ["opaque", "filename", "synthetic"].join("-");
  const unrelatedFilename = ["internal", "source", "name"].join("-");
  writeFileSync(join(cwd, `${secretInFilename}.env`), `GITHUB_TOKEN=${secretInFilename} # ${fakeAccessKey}\n`);
  writeFileSync(join(cwd, `${unrelatedFilename}.env`), `GITHUB_TOKEN=${secretInFilename}\n`);

  const result = scan(cwd);
  assert.equal(result.status, 1);
  const output = result.stdout + result.stderr;
  for (const value of [secretInFilename, unrelatedFilename, fakeAccessKey]) {
    assert.ok(!output.includes(value), "file paths and matches must be omitted");
  }
  assert.match(output, /file #\d+:1: AWS access key ID/);
  assert.equal(output.match(/file #\d+:1: credential assignment/g)?.length, 2);
});

test("secret scanner detects adjacent-line literals, quoted YAML keys and shell terminators", async (t) => {
  const secret = ["opaque", "synthetic", "no-service"].join("-");
  const fixtures = [
    ["quoted-key.yml", `  "OPENAI_API_KEY": ${secret}`, 1],
    ["multiline.js", `const stripeSecretKey =\n  "${secret}";`, 1],
    ["ternary-double.js", `let stripeSecretKey; const value = useLive ? stripeSecretKey =\n  "${secret}" : null;`, 1],
    ["ternary-single.js", `const value = useLive ? process.env.GITHUB_TOKEN =\n  '${secret}': null;`, 1],
    ["multiline.json", `{\n  "AWS_SECRET_ACCESS_KEY":\n    "${secret}"\n}`, 2],
    ["multiline.yml", `  "OPENAI_API_KEY":\n    "${secret}:value"\n`, 1],
    ["assignment.sh", `GITHUB_TOKEN=${secret};\n`, 1],
    ["export.sh", `export CLAB_TRANSLATION_API_TOKEN=${secret}; # comment\n`, 1],
  ];
  for (const [filename, contents, line] of fixtures) {
    await t.test(filename, (t) => {
      const cwd = createRepository(t);
      writeFileSync(join(cwd, filename), contents);
      const result = scan(cwd);
      assert.equal(result.status, 1);
      assert.equal(result.stdout, "");
      assert.equal(result.stderr.trim(), `[secret-scan] file #1:${line}: credential assignment`);
      assert.equal((result.stdout + result.stderr).includes(secret), false);
    });
  }
});

test("secret scanner accepts empty YAML credentials before quoted sibling keys", (t) => {
  const cwd = createRepository(t);
  writeFileSync(join(cwd, "settings.yml"), [
    "credentials:",
    '  "OPENAI_API_KEY":',
    '  "description": "use the secret store"',
    "  GITHUB_TOKEN:",
    "  'source''s label': new release",
  ].join("\n"));

  const result = scan(cwd);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  assert.match(result.stdout, /no potential secrets found/i);
});
