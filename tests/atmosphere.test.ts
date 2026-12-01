import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

test("focus preference and atmospheric shell preserve a distraction-free session", () => {
  const app = readFileSync(resolve("src/App.tsx"), "utf8");
  const shell = readFileSync(resolve("src/components/Shell.tsx"), "utf8");
  const styles = readFileSync(resolve("src/styles.css"), "utf8");
  const session = readFileSync(resolve("src/components/SessionView.tsx"), "utf8");

  assert.match(app, /cloud-certification-lab:focus-mode/);
  assert.match(app, /cloud-certification-lab:atmosphere/);
  assert.match(shell, /Focus mode/);
  assert.match(shell, /aria-pressed=\{focusMode\}/);
  assert.match(shell, /className="sky-canvas"/);
  assert.match(shell, /sky-haze.*sky-halo.*sky-far-clouds.*sky-cloud-bank.*sky-cloud-bank-two.*sky-cloud-drift.*sky-near-cloud/s);
  assert.match(shell, /atmosphere-\$\{atmosphere\}/);
  assert.match(shell, /atmosphere-toggle/);
  assert.match(shell, /certification: "Certification"/);
  assert.match(shell, /<select aria-label=\{copy.certification\} value=\{certificationId\} onChange=\{.*onCertificationChange/s);
  assert.match(shell, /certifications\.map\(.*<option.*value=\{item\.id\}>\{item\.shortName\}/s);
  assert.match(shell, /Switch to/);
  assert.match(shell, /AtmosphereIcon/);
  assert.match(shell, /<footer className="app-footer">/);
  assert.match(styles, /\.focus-mode \.sky-canvas \{ display: none; \}/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)/);
  for (const mood of ["day", "dusk", "night"]) assert.match(styles, new RegExp(`\\.atmosphere-${mood}`));
  assert.match(styles, /button:not\(:disabled\):active/);
  assert.doesNotMatch(session, /sky-canvas|focus-mode/);
});
