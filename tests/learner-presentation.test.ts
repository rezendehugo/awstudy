import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { AIF_V11_QUESTIONS } from "../server/aif-v11-questions.ts";
import { learnerCertifications, learnerContent, learnerCoverage, learnerPresentation } from "../server/learner-bootstrap.ts";
import { SEEDED_QUESTIONS } from "../server/questions.ts";
import { CERTIFICATIONS } from "../shared/constants.ts";
import type { ContentSection, ObjectiveCoverage } from "../shared/types.ts";
import type { BootstrapData } from "../src/api.ts";

const forbiddenPresentationCopy = /\bv\d+(?:\.\d+)+\b|guide version|publication date|verification date|\bDomain\s+\d+\b|\bObjective\s+\d+(?:\.\d+)*\b/i;

test("learner bootstrap mapper strips source-guide metadata", () => {
  const content: ContentSection[] = [{
    id: "sample", certificationId: "aif-c01", domainId: 1, title: "Sample", overview: "Study this", topics: [], comparisons: [],
    theory: [{ id: "idea", objective: "1.1", title: "Idea", summary: "", paragraphs: [], keyPoints: [], examFocus: "" }], traps: [], recall: [],
    sources: [], verifiedAt: "2026-09-24",
  }];
  const coverage: ObjectiveCoverage[] = [{
    certificationId: "aif-c01", domainId: 1, objective: "1.1", label: "A learner topic", source: "https://example.com", status: "added", learnSections: 1, questionCount: 2, verifiedAt: "2026-09-24",
  }];
  const payload = JSON.stringify(learnerPresentation({
    certifications: learnerCertifications(CERTIFICATIONS),
    content: learnerContent(content),
    coverage: learnerCoverage(coverage),
  }));

  assert.doesNotMatch(payload, /guideVersion|verifiedAt|"objective"/);
  assert.doesNotMatch(payload, forbiddenPresentationCopy);
});

test("question stems and explanations are free of internal guide labels", () => {
  for (const question of [...SEEDED_QUESTIONS, ...AIF_V11_QUESTIONS]) {
    assert.doesNotMatch(`${question.stem}\n${question.explanation}`, forbiddenPresentationCopy, question.id);
  }
});

test("learner navigation contains only the five study destinations", () => {
  const shell = readFileSync(resolve("src/components/Shell.tsx"), "utf8");
  const nav = shell.match(/const NAV:[\s\S]*?= \[([\s\S]*?)\];/)?.[1];
  assert.ok(nav, "expected a primary navigation definition");
  assert.deepEqual([...nav.matchAll(/label: "([^"]+)"/g)].map(([, label]) => label),
    ["Home", "Learn", "Practice", "Simulation", "Results"]);
  assert.match(shell, /<footer className="app-footer">/);
  assert.match(shell, /<a href="\/licenses\/cloudcertprep-mit\.txt"[^>]*>CloudCertPrep MIT License<\/a>/);
  assert.match(shell, /<a href="\/licenses\/aib-c01-source-attribution\.txt"[^>]*>\{copy\.license\}<\/a>/);
  assert.doesNotMatch(shell, /sidebar-note|guideVersion|verifiedAt/);
});

test("guest home renders three equivalent certification buttons in English and Portuguese", async () => {
  // The Node test runner strips TypeScript types but does not transform JSX.
  const homeUrl = new URL("../src/components/HomeView.tsx", import.meta.url);
  const loader = registerHooks({
    load(url, context, nextLoad) {
      if (url !== homeUrl.href) return nextLoad(url, context);
      const { outputText } = ts.transpileModule(readFileSync(homeUrl, "utf8"), {
        compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
      });
      return { format: "module", source: outputText, shortCircuit: true };
    },
  });
  const { HomeView } = await import("../src/components/HomeView.tsx").finally(() => loader.deregister());
  const data: BootstrapData = {
    certifications: learnerCertifications(CERTIFICATIONS),
    content: [],
    banks: {
      "clf-c02": { total: 10, domains: [] },
      "aif-c01": { total: 10, domains: [] },
      "aib-c01": { total: 10, domains: [] },
    },
    activeAttempt: null,
    recentResults: [],
  };
  for (const locale of ["en", "pt-BR"] as const) {
    const html = renderToStaticMarkup(createElement(HomeView, {
      data, locale, certificationId: "aif-c01",
      onNavigate() {}, onLearn() {}, onResume() {}, onSelectCertification() {},
    }));
    const buttons = [...html.matchAll(/<button type="button" class="certification-card">([\s\S]*?)<\/button>/g)];
    assert.equal(buttons.length, 3, locale);
    for (const [code, name] of [
      ["CLF-C02", "AWS Certified Cloud Practitioner"],
      ["AIF-C01", "AWS Certified AI Practitioner"],
      ["AIB-C01", "AWS Certified AI Business Strategist"],
    ] as const) {
      assert.equal(buttons.filter(([, label]) => label?.includes(code) && label.includes(name)).length, 1);
    }
    assert.match(html, locale === "en" ? /Choose a certification/ : /Escolha uma certificação/);
    assert.match(html, locale === "en" ? /this browser.*Clear study history/ : /a este navegador.*Apagar histórico de estudo/);
  }
});
