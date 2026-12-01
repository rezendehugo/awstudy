#!/usr/bin/env node
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join, resolve } from "node:path";

const run = promisify(execFile);
const root = resolve(import.meta.dirname, "..");
const repository = "https://github.com/nastaso/cloudcertprep";
const certifications = ["aif-c01", "clf-c02"];
const commitArg = process.argv.find((arg) => arg.startsWith("--commit="))?.slice(9);
const apply = process.argv.includes("--apply");

if (apply && !commitArg) {
  console.error("Refusing to apply without --commit=<exact SHA>.");
  process.exit(2);
}

const temp = await mkdtemp(join("/private/tmp", "cloudcertprep-update-"));
try {
  await run("git", ["clone", "--quiet", "--depth", "1", repository, temp]);
  if (commitArg) {
    await run("git", ["-C", temp, "fetch", "--quiet", "--depth", "1", "origin", commitArg]);
    await run("git", ["-C", temp, "checkout", "--quiet", "--detach", commitArg]);
  }
  const { stdout: sha } = await run("git", ["-C", temp, "rev-parse", "HEAD"]);
  const actualSha = sha.trim();
  if (commitArg && actualSha !== commitArg) {
    throw new Error(`Requested commit ${commitArg} but fetched ${actualSha}`);
  }
  const license = await readFile(join(temp, "LICENSE"), "utf8");
  if (!license.includes("MIT License") || !license.includes("Alex Santonastaso")) {
    throw new Error("Unexpected or missing MIT license attribution");
  }

  const summary = { commitSha: actualSha, certifications: {}, changes: [] };
  for (const cert of certifications) {
    const sourceDir = join(temp, "src", "data", cert);
    const targetDir = join(root, "vendor", "cloudcertprep", cert);
    const files = (await import("node:fs/promises")).readdir(sourceDir)
      .then((names) => names.filter((name) => /^domain\d+\.json$/.test(name)).sort());
    const names = await files;
    let total = 0;
    const domains = [];
    for (const name of names) {
      const incoming = JSON.parse(await readFile(join(sourceDir, name), "utf8"));
      if (!Array.isArray(incoming)) throw new Error(`${cert}/${name} is not an array`);
      const ids = new Set();
      for (const question of incoming) {
        if (!question?.id || ids.has(question.id) || !question.question || !question.options || !question.explanation) {
          throw new Error(`Invalid or duplicate question in ${cert}/${name}`);
        }
        ids.add(question.id);
      }
      total += incoming.length;
      domains.push(incoming.length);
      const existingPath = join(targetDir, name);
      const existing = existsSync(existingPath) ? JSON.parse(await readFile(existingPath, "utf8")) : null;
      if (JSON.stringify(existing) !== JSON.stringify(incoming)) {
        summary.changes.push(`${cert}/${name}`);
      }
      if (apply) await cp(join(sourceDir, name), existingPath);
    }
    summary.certifications[cert] = { questionCount: total, domains };
  }
  console.log(JSON.stringify(summary, null, 2));
  if (apply) {
    const manifest = {
      schemaVersion: 1,
      repository,
      commitSha: actualSha,
      importedAt: new Date().toISOString().slice(0, 10),
      license: "MIT",
      copyright: "Copyright (c) 2026 Alex Santonastaso",
      disclaimer: "CloudCertPrep and this study app are not affiliated with or endorsed by Amazon Web Services.",
      certifications: summary.certifications,
    };
    await writeFile(join(root, "vendor", "cloudcertprep", "manifest.json"), JSON.stringify(manifest, null, 2) + "\\n");
  } else {
    console.log("Preview only. Re-run with the same exact --commit=<SHA> and --apply after review.");
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}
