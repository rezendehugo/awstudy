import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { CLOUDCERTPREP_SOURCE_REVISION, ROOT, SOURCES, hashText, loadDomain } from "./translation-segments.mjs";

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  process.stdout.write(
    "Usage: npm run translation:promote-ptbr\n\n" +
    "Promotes a complete publishable translation snapshot into the generated PT-BR question banks.\n" +
    "Set TRANSLATION_SNAPSHOT to override work/translation-staging/study-bank.snapshot.json.\n",
  );
  process.exit(0);
}
if (args.length) throw new Error(`unknown arguments: ${args.join(" ")}`);

const SNAPSHOT = resolve(process.env.TRANSLATION_SNAPSHOT ?? resolve(ROOT, "work", "translation-staging", "study-bank.snapshot.json"));
const DESTINATION = resolve(ROOT, "src", "localization", "generated");
const result = JSON.parse(await readFile(SNAPSHOT, "utf8"));

if (result.schemaVersion !== 1 || result.licenseTrack !== "publishable" || !result.checksum) {
  throw new Error("translation snapshot must be checksummed and publishable");
}
if (result.sourceId !== "cloud-certification-study-bank") {
  throw new Error(`unexpected translation source: ${result.sourceId}`);
}

const byHash = new Map(result.segments.map((segment) => [segment.sourceHash, segment]));

function translated(text) {
  const sourceHash = hashText(text);
  const segment = byHash.get(sourceHash);
  if (!segment || segment.source !== text || typeof segment.translation !== "string" || !segment.translation.trim()) {
    throw new Error(`missing or stale translation for source hash ${sourceHash}`);
  }
  return segment.translation;
}

await mkdir(DESTINATION, { recursive: true });
for (const source of SOURCES) {
  const destination = resolve(DESTINATION, `cloudcertprep-${source.certificationId}.pt-BR.json`);
  let existing = {};
  try { existing = JSON.parse(await readFile(destination, "utf8")); } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const output = {};
  for (let domain = 1; domain <= source.domainCount; domain += 1) {
    const questions = await loadDomain(source.certificationId, domain);
    for (const question of questions) {
      const sourceHash = hashText(JSON.stringify({
        question: question.question, options: question.options ?? {}, targets: question.targets ?? {},
        explanation: question.explanation,
      }));
      const prior = existing[question.id];
      if (["human-reviewed", "reviewed"].includes(prior?.status) && prior.sourceHash === sourceHash) {
        output[question.id] = prior;
        continue;
      }
      output[question.id] = {
        stem: translated(question.question),
        options: Object.fromEntries(Object.entries(question.options ?? {}).map(([id, text]) => [id, translated(text)])),
        ...(question.targets ? { matchChoices: Object.fromEntries(
          Object.entries(question.targets).map(([id, text]) => [id, translated(text)]),
        ) } : {}),
        explanation: translated(question.explanation),
        status: "machine-draft",
        sourceRevision: CLOUDCERTPREP_SOURCE_REVISION,
        sourceHash,
        translationSnapshot: result.checksum,
      };
    }
  }
  await writeFile(destination, JSON.stringify(output, null, 2) + "\n");
  process.stderr.write(`Promoted ${Object.keys(output).length} PT-BR entries to ${destination}\n`);
}
