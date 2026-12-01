import assert from "node:assert/strict";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = fileURLToPath(new URL("../", import.meta.url));
const previewImage = "/images/cloud-certification-lab-mark.png";
let outputDir;
let html;

before(async () => {
  outputDir = await mkdtemp(join(tmpdir(), "study-lab-html-"));
  await build({ root, build: { outDir: outputDir }, logLevel: "silent" });
  html = await readFile(join(outputDir, "index.html"), "utf8");
});

after(async () => {
  if (outputDir) await rm(outputDir, { recursive: true, force: true });
});

function metaContent(attribute, name) {
  const tag = html.match(/<meta\b[^>]*>/gi)?.find((tag) => tag.includes(`${attribute}="${name}"`));
  return tag?.match(/\bcontent="([^"]*)"/i)?.[1] ?? "";
}

test("initial HTML describes the public study lab in English", () => {
  assert.match(html, /<html\b[^>]*\blang="en"/i);
  assert.match(html, /<title>[^<]*AWS Certification Study Lab[^<]*<\/title>/i);
  const description = metaContent("name", "description");
  assert.match(description, /free/i);
  assert.match(description, /independent/i);
  for (const certification of ["CLF-C02", "AIF-C01", "AIB-C01"]) {
    assert.ok(description.includes(certification), `Description is missing ${certification}`);
  }
});

test("share cards describe the lab and point to the shipped product mark", async () => {
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1];
  const description = metaContent("name", "description");
  assert.equal(metaContent("property", "og:type"), "website");
  assert.equal(metaContent("property", "og:title"), title);
  assert.equal(metaContent("property", "og:description"), description);
  assert.equal(metaContent("property", "og:image"), previewImage);
  assert.ok(metaContent("property", "og:image:alt"));
  assert.equal(metaContent("name", "twitter:card"), "summary");
  assert.equal(metaContent("name", "twitter:title"), title);
  assert.equal(metaContent("name", "twitter:description"), description);
  assert.equal(metaContent("name", "twitter:image"), previewImage);
  assert.ok(metaContent("name", "twitter:image:alt"));
  assert.doesNotMatch(html, /\brel="canonical"|\bproperty="og:url"|\bname="twitter:(?:site|creator)"/i);
  await access(join(outputDir, previewImage));
});

test("visitors without JavaScript can learn what is available and how to start", () => {
  const fallback = html.match(/<noscript>([\s\S]*?)<\/noscript>/i)?.[1] ?? "";
  assert.match(fallback, /<h1>[^<]*AWS Certification Study Lab[^<]*<\/h1>/i);
  assert.match(fallback, /guest/i);
  assert.match(fallback, /enable JavaScript/i);
  assert.match(fallback, /independent/i);
  assert.match(fallback, /(?:no affiliation with|not affiliated with)[^.<]*Amazon Web Services/i);
  for (const certification of ["CLF-C02", "AIF-C01", "AIB-C01"]) {
    assert.ok(fallback.includes(certification), `Fallback is missing ${certification}`);
  }
});
