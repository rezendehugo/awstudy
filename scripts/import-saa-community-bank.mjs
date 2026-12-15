import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const COMMIT = "68976650414b8465af0383ef51fc88d5618310ae";
const REPOSITORY = "https://github.com/zghanw/aws-solutions-architect-associate";
const VERIFIED_AT = "2026-12-15";
const OUTPUT = resolve(fileURLToPath(new URL("../vendor/zghanw/saa-c03", import.meta.url)));
const LICENSE_OUTPUT = resolve(fileURLToPath(new URL("../public/licenses", import.meta.url)));

function propertyName(property) {
  if (!ts.isPropertyAssignment(property)) return null;
  const name = property.name;
  return ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : null;
}

function literal(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) {
    return Object.fromEntries(node.properties.map((property) => {
      const name = propertyName(property);
      if (!name || !ts.isPropertyAssignment(property)) throw new Error("Unsupported question data property");
      return [name, literal(property.initializer)];
    }));
  }
  throw new Error(`Unsupported data expression: ${ts.SyntaxKind[node.kind]}`);
}

function extractQuestions(source, filename) {
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.ESNext, true, ts.ScriptKind.JS);
  let objects = [];
  function visit(node) {
    if (ts.isArrayLiteralExpression(node)) {
      const items = node.elements.filter((element) => ts.isObjectLiteralExpression(element));
      if (items.length && items.every((item) => item.properties.some((property) => propertyName(property) === "q"))) {
        objects = items.map(literal);
        return;
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  if (!objects.length) throw new Error(`${filename}: no literal question array found`);
  return objects;
}

async function fetchText(path) {
  const url = `${REPOSITORY}/raw/${COMMIT}/${path}`;
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) throw new Error(`Could not fetch ${path}: HTTP ${response.status}`);
  return response.text();
}

const license = await fetchText("LICENSE");
if (!license.includes("MIT License") || !license.includes("Copyright (c) 2026 zghanw")) {
  throw new Error("The pinned upstream MIT license or copyright notice did not match expectations");
}

const imported = [];
for (let domainId = 1; domainId <= 4; domainId += 1) {
  const sourcePath = `data/d${domainId}.js`;
  const source = await fetchText(sourcePath);
  const questions = extractQuestions(source, sourcePath);
  const ids = new Set();
  for (const question of questions) {
    if (question.d !== domainId || typeof question.id !== "string" || ids.has(question.id)) {
      throw new Error(`${sourcePath}: invalid or duplicate question identity`);
    }
    ids.add(question.id);
    if (typeof question.q !== "string" || !Array.isArray(question.o) || !Array.isArray(question.a) || !Array.isArray(question.r)) {
      throw new Error(`${sourcePath}/${question.id}: incomplete question`);
    }
    if (question.o.length !== (question.a.length > 1 ? 5 : 4) || question.r.length !== question.o.length) {
      throw new Error(`${sourcePath}/${question.id}: option, answer, or rationale count is invalid`);
    }
    if (question.a.length < 1 || question.a.length > 3 || question.a.some((answer) => !Number.isInteger(answer) || answer < 0 || answer >= question.o.length)) {
      throw new Error(`${sourcePath}/${question.id}: invalid answer indexes`);
    }
  }
  imported.push({
    domainId,
    sourcePath,
    verifiedAt: VERIFIED_AT,
    questions,
  });
}

const total = imported.reduce((sum, domain) => sum + domain.questions.length, 0);
if (total !== 200 || imported.some((domain, index) => domain.questions.length !== [60, 52, 48, 40][index])) {
  throw new Error(`Expected 200 questions (60/52/48/40 per domain), received ${total}: ${imported.map((domain) => domain.questions.length).join("/")}`);
}

await mkdir(OUTPUT, { recursive: true });
await mkdir(LICENSE_OUTPUT, { recursive: true });
for (const domain of imported) {
  await writeFile(resolve(OUTPUT, `domain${domain.domainId}.json`), `${JSON.stringify({ repository: REPOSITORY, commit: COMMIT, ...domain }, null, 2)}\n`);
}
await writeFile(resolve(OUTPUT, "LICENSE"), license);
await writeFile(resolve(LICENSE_OUTPUT, "saa-zghanw-mit.txt"), license);
await writeFile(resolve(LICENSE_OUTPUT, "saa-source-attribution.txt"), `SAA-C03 question bank source attribution\n\n200 questions from ${REPOSITORY}\nPinned source commit: ${COMMIT}\nSource files: data/d1.js, data/d2.js, data/d3.js, data/d4.js\nCopyright © 2026 zghanw. Distributed under the MIT License; see saa-zghanw-mit.txt.\n\nThis study app and the upstream repository are independent and are not affiliated with, endorsed by, or sponsored by Amazon Web Services. AWS is a trademark of Amazon.com, Inc. or its affiliates.\n`);
console.log(`Imported ${total} questions from ${REPOSITORY} at ${COMMIT} (MIT, Copyright © 2026 zghanw).`);
