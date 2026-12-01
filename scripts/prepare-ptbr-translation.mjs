import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { ROOT, SOURCES, domainSegments, hashText, loadDomain } from "./translation-segments.mjs";

const STAGING = resolve(ROOT, "work", "translation-staging");
const DATASET = resolve(STAGING, "study-bank.en.jsonl");
const MANIFEST = resolve(STAGING, "study-bank.manifest.json");
const unique = new Map();
const occurrences = [];
let questionCount = 0;

for (const source of SOURCES) {
  for (let domain = 1; domain <= source.domainCount; domain += 1) {
    const questions = await loadDomain(source.certificationId, domain);
    questionCount += questions.length;
    for (const segment of domainSegments(source.certificationId, questions)) {
      const hash = hashText(segment.text);
      const canonicalId = `text:${hash}`;
      if (!unique.has(hash)) unique.set(hash, { id: canonicalId, kind: segment.kind, text: segment.text });
      occurrences.push({ ...segment, sourceHash: hash, canonicalId });
    }
  }
}

await mkdir(STAGING, { recursive: true });
await writeFile(DATASET, [...unique.values()].map((row) => JSON.stringify(row)).join("\n") + "\n");
await writeFile(MANIFEST, JSON.stringify({
  schemaVersion: 1,
  sourceId: "cloud-certification-study-bank",
  questions: questionCount,
  occurrences: occurrences.length,
  uniqueTexts: unique.size,
  occurrencesById: Object.fromEntries(occurrences.map((row) => [row.id, {
    canonicalId: row.canonicalId, sourceHash: row.sourceHash, kind: row.kind, groupId: row.groupId,
  }])),
}, null, 2) + "\n");

process.stdout.write(JSON.stringify({ dataset: DATASET, manifest: MANIFEST, questions: questionCount,
  occurrences: occurrences.length, uniqueTexts: unique.size }, null, 2) + "\n");
