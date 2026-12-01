import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const root = fileURLToPath(new URL("../", import.meta.url));
const vite = fileURLToPath(new URL("./bin/vite.js", import.meta.resolve("vite/package.json")));
const previewImage = "/images/cloud-certification-lab-mark.png";
const exec = promisify(execFile);
let outputDir;
let html;
let head;

async function buildHtml(name, publicSiteUrl) {
  const env = { ...process.env, APP_ORIGIN: "https://private.test" };
  delete env.PUBLIC_SITE_URL;
  if (publicSiteUrl !== undefined) env.PUBLIC_SITE_URL = publicSiteUrl;
  const outDir = join(outputDir, name);
  await exec(process.execPath, [vite, "build", "--outDir", outDir, "--logLevel", "error"], { cwd: root, env });
  return readFile(join(outDir, "index.html"), "utf8");
}

before(async () => {
  outputDir = await mkdtemp(join(tmpdir(), "study-lab-html-"));
  html = await buildHtml("default");
  head = parseHead(html);
});

after(async () => {
  if (outputDir) await rm(outputDir, { recursive: true, force: true });
});

function parseHead(document) {
  const withoutComments = document.replace(/<!--[\s\S]*?-->/g, "");
  const head = withoutComments.match(/<head(?:\s[^>]*)?>([\s\S]*?)<\/head\s*>/i)?.[1] ?? "";
  const tags = head.matchAll(
    /<(script|style|title|template|noscript)(?=[\s>])[^>]*>[\s\S]*?<\/\1\s*>|<(meta|link)(?=[\s/>])((?:[^>"']|"[^"]*"|'[^']*')*)>/gi,
  );
  return Array.from(tags).flatMap(([, , tag, attrs]) => {
    if (!tag) return [];
    const attributes = new Map();
    for (const [, name, doubleQuoted, singleQuoted, unquoted] of attrs.matchAll(
      /\s+([^\s=/'"<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"'=<`]+)))?/g,
    )) {
      const key = name.toLowerCase();
      if (!attributes.has(key)) attributes.set(key, doubleQuoted ?? singleQuoted ?? unquoted ?? "");
    }
    return [{ tag: tag.toLowerCase(), attributes }];
  });
}

function attributeValues(head, tag, key, value, attribute) {
  return head
    .filter((element) => element.tag === tag && element.attributes.get(key) === value)
    .map((element) => element.attributes.get(attribute));
}

function metaContent(head, key, value) {
  const values = attributeValues(head, "meta", key, value, "content");
  assert.ok(values.length <= 1, `Duplicate metadata for ${key}=${value}`);
  return values[0];
}

test("metadata checks recognize only actual tags and exact head attributes", () => {
  const exampleHead = parseHead(`<html><head>
    <!-- <meta name="description" content="comment"> -->
    <script>const text = '<meta name="description" content="script">';</script>
    <meta data-name="description" content="data-name">
    <meta name="description" data-content="data-content" content='actual'>
  </head><body><meta name="description" content="body"></body></html>`);
  assert.equal(metaContent(exampleHead, "name", "description"), "actual");
});

test("initial HTML describes the public study lab in English", () => {
  assert.match(html, /<html\b[^>]*\blang="en"/i);
  assert.match(html, /<title>[^<]*AWS Certification Study Lab[^<]*<\/title>/i);
  const description = metaContent(head, "name", "description");
  assert.match(description, /free/i);
  assert.match(description, /independent/i);
  for (const certification of ["CLF-C02", "AIF-C01", "AIB-C01"]) {
    assert.ok(description.includes(certification), `Description is missing ${certification}`);
  }
});

test("without a public URL, share cards use the local mark and omit the canonical URL", async () => {
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1];
  const description = metaContent(head, "name", "description");
  assert.equal(metaContent(head, "property", "og:type"), "website");
  assert.equal(metaContent(head, "property", "og:title"), title);
  assert.equal(metaContent(head, "property", "og:description"), description);
  assert.equal(metaContent(head, "property", "og:image"), previewImage);
  assert.ok(metaContent(head, "property", "og:image:alt"));
  assert.equal(metaContent(head, "name", "twitter:card"), "summary");
  assert.equal(metaContent(head, "name", "twitter:title"), title);
  assert.equal(metaContent(head, "name", "twitter:description"), description);
  assert.equal(metaContent(head, "name", "twitter:image"), previewImage);
  assert.ok(metaContent(head, "name", "twitter:image:alt"));
  assert.deepEqual(attributeValues(head, "link", "rel", "canonical", "href"), []);
  assert.equal(metaContent(head, "property", "og:url"), undefined);
  assert.equal(metaContent(head, "name", "twitter:site"), undefined);
  assert.equal(metaContent(head, "name", "twitter:creator"), undefined);
  await access(join(outputDir, "default", previewImage));
});

test("an HTTPS project URL gives share crawlers the page and image URLs under its path", async () => {
  const configuredHead = parseHead(await buildHtml("project", "https://study-lab.test/project"));
  const pageUrl = "https://study-lab.test/project/";
  const imageUrl = "https://study-lab.test/project/images/cloud-certification-lab-mark.png";
  assert.deepEqual(attributeValues(configuredHead, "link", "rel", "canonical", "href"), [pageUrl]);
  assert.equal(metaContent(configuredHead, "property", "og:url"), pageUrl);
  assert.equal(metaContent(configuredHead, "property", "og:image"), imageUrl);
  assert.equal(metaContent(configuredHead, "name", "twitter:image"), imageUrl);
  await access(join(outputDir, "project", previewImage));
});

test("invalid public URLs fail the build", async (t) => {
  const invalidUrls = {
    "non-HTTPS": "http://study-lab.test/",
    "relative": "/study-lab/",
    "malformed HTTPS": "https:/study-lab.test/",
    "credentials": "https://user:password@study-lab.test/",
    "query": "https://study-lab.test/?",
    "fragment": "https://study-lab.test/#",
  };
  for (const [name, url] of Object.entries(invalidUrls)) {
    await t.test(name, async () => {
      await assert.rejects(buildHtml(name, url), /PUBLIC_SITE_URL must be an absolute HTTPS URL/);
    });
  }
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
