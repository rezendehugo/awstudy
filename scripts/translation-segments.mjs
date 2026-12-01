import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export const ROOT = process.cwd();
export const CLOUDCERTPREP_SOURCE_REVISION = "9367b00d9f5b39676f4ec3413304d91a7dccbbfb";
export const SOURCES = [
  { certificationId: "aif-c01", domainCount: 5 },
  { certificationId: "clf-c02", domainCount: 4 },
];

export function hashText(text) {
  return createHash("sha256").update(text).digest("hex");
}

export async function loadDomain(certificationId, domain) {
  const path = resolve(ROOT, "vendor", "cloudcertprep", certificationId, `domain${domain}.json`);
  return JSON.parse(await readFile(path, "utf8"));
}

export function questionSegments(certificationId, question) {
  const groupId = `cloudcertprep:${certificationId}:${question.id}`;
  return [
    { id: `${question.id}/stem`, groupId, kind: "stem", text: question.question },
    ...Object.entries(question.options ?? {}).map(([id, text]) => ({
      id: `${question.id}/option/${id}`, groupId, kind: "option", text,
    })),
    ...Object.entries(question.targets ?? {}).map(([id, text]) => ({
      id: `${question.id}/match-choice/${id}`, groupId, kind: "match-choice", text,
    })),
    { id: `${question.id}/explanation`, groupId, kind: "explanation", text: question.explanation },
  ];
}

export function domainSegments(certificationId, questions) {
  return questions.flatMap((question) => questionSegments(certificationId, question));
}
