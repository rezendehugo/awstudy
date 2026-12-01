import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

const ROOT = process.cwd();
const ENDPOINT = "https://translate.googleapis.com/translate_a/single";
const SOURCE_REVISION = "9367b00d9f5b39676f4ec3413304d91a7dccbbfb";
const CONCURRENCY = 1;
const CACHE_PATH = resolve(ROOT, "work", "ptbr-translation-cache.json");
const SEPARATOR = "[[[CLAB_SEGMENT_9F3A]]]";

async function loadQuestions(certificationId, domainCount) {
  const questions = [];
  for (let domain = 1; domain <= domainCount; domain += 1) {
    const path = resolve(ROOT, "vendor", "cloudcertprep", certificationId, `domain${domain}.json`);
    questions.push(...JSON.parse(await readFile(path, "utf8")));
  }
  return questions;
}

async function translate(text, attempt = 0) {
  if (!text.trim()) return text;
  const body = new URLSearchParams({ client: "gtx", sl: "en", tl: "pt-BR", dt: "t", q: text });
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "Cloud-Certification-Lab localization build" },
      body,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    const translated = payload?.[0]?.map((part) => part?.[0] ?? "").join("");
    if (!translated) throw new Error("empty translation");
    return translated;
  } catch (error) {
    if (attempt >= 14) throw error;
    await new Promise((resolveDelay) => setTimeout(resolveDelay, Math.min(60_000, 1_000 * (2 ** attempt))));
    return translate(text, attempt + 1);
  }
}

async function translateUnique(strings) {
  const unique = [...new Set(strings)];
  await mkdir(resolve(ROOT, "work"), { recursive: true });
  let cached = {};
  try { cached = JSON.parse(await readFile(CACHE_PATH, "utf8")); } catch { /* first run */ }
  const output = new Map(Object.entries(cached));
  const pending = unique.filter((source) => !output.has(source));
  const batches = [];
  for (let index = 0; index < pending.length;) {
    const batch = [];
    let size = 0;
    while (index < pending.length && batch.length < 12 && size + pending[index].length < 7_500) {
      batch.push(pending[index]);
      size += pending[index].length + SEPARATOR.length + 2;
      index += 1;
    }
    if (!batch.length) { batch.push(pending[index]); index += 1; }
    batches.push(batch);
  }
  let cursor = 0;
  async function worker() {
    while (cursor < batches.length) {
      const index = cursor;
      cursor += 1;
      const batch = batches[index];
      const combined = batch.join(`\n${SEPARATOR}\n`);
      const result = await translate(combined);
      const parts = result.split(SEPARATOR).map((part) => part.trim());
      if (parts.length !== batch.length) throw new Error(`Translation batch ${index + 1} lost its segment markers`);
      batch.forEach((source, partIndex) => output.set(source, parts[partIndex]));
      await writeFile(CACHE_PATH, JSON.stringify(Object.fromEntries(output)));
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 350));
      if ((index + 1) % 25 === 0) process.stderr.write(`Translated ${output.size}/${unique.length} strings\n`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  return output;
}

function collectStrings(questions) {
  return questions.flatMap((question) => [
    question.question,
    ...Object.values(question.options ?? {}),
    ...Object.values(question.targets ?? {}),
    question.explanation,
  ]);
}

function buildMap(questions, translated) {
  return Object.fromEntries(questions.map((question) => [question.id, {
    stem: translated.get(question.question),
    options: Object.fromEntries(Object.entries(question.options ?? {}).map(([id, text]) => [id, translated.get(text)])),
    ...(question.targets ? { matchChoices: Object.fromEntries(Object.entries(question.targets).map(([id, text]) => [id, translated.get(text)])) } : {}),
    explanation: translated.get(question.explanation),
    status: "machine-draft",
    sourceRevision: SOURCE_REVISION,
    sourceHash: createHash("sha256").update(JSON.stringify({
      question: question.question,
      options: question.options ?? {},
      targets: question.targets ?? {},
      explanation: question.explanation,
    })).digest("hex"),
  }]));
}

const sources = [
  { id: "aif-c01", domains: 5 },
  { id: "clf-c02", domains: 4 },
];
const loaded = await Promise.all(sources.map(async (source) => ({ ...source, questions: await loadQuestions(source.id, source.domains) })));
const translated = await translateUnique(loaded.flatMap((source) => collectStrings(source.questions)));
await mkdir(resolve(ROOT, "src", "localization", "generated"), { recursive: true });
for (const source of loaded) {
  const destination = resolve(ROOT, "src", "localization", "generated", `cloudcertprep-${source.id}.pt-BR.json`);
  await writeFile(destination, `${JSON.stringify(buildMap(source.questions, translated), null, 2)}\n`);
  process.stderr.write(`Wrote ${source.questions.length} questions to ${destination}\n`);
}
