import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { AIB_CONTENT } from "../server/aib-content.ts";
import { AIF_V11_QUESTIONS } from "../server/aif-v11-questions.ts";
import { learnerCertifications, learnerContent, learnerCoverage, learnerPresentation } from "../server/learner-bootstrap.ts";
import { SEEDED_QUESTIONS } from "../server/questions.ts";
import { CERTIFICATIONS, certificationById } from "../shared/constants.ts";
import type { ContentSection, ObjectiveCoverage } from "../shared/types.ts";
import type { BootstrapData } from "../src/api.ts";
import { localizeContentSections } from "../src/localization/content.pt-BR.ts";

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

// The Node test runner strips TypeScript types but does not transform JSX.
function jsxLoader(componentUrl: URL) {
  return registerHooks({
    load(url, context, nextLoad) {
      if (url !== componentUrl.href && !url.endsWith("/src/components/CertificationIcon.tsx")) return nextLoad(url, context);
      const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
        compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
      });
      return { format: "module", source: outputText, shortCircuit: true };
    },
  });
}

test("guest home renders three equivalent certification buttons in English and Portuguese", async () => {
  const loader = jsxLoader(new URL("../src/components/HomeView.tsx", import.meta.url));
  const { HomeView } = await import("../src/components/HomeView.tsx").finally(() => loader.deregister());
  const data: BootstrapData = {
    certifications: learnerCertifications(CERTIFICATIONS),
    content: [],
    banks: {
      "clf-c02": { total: 10, domains: [] },
      "aif-c01": { total: 10, domains: [] },
      "aib-c01": { total: 10, domains: [] },
      "saa-c03": { total: 10, domains: [] },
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
    assert.equal(buttons.length, 4, locale);
    assert.equal(buttons.filter(([, label]) => label?.includes('class="certification-icon"') && label.includes('aria-hidden="true"')).length, 4);
    for (const [code, name] of [
      ["CLF-C02", "AWS Certified Cloud Practitioner"],
      ["AIF-C01", "AWS Certified AI Practitioner"],
      ["AIB-C01", "AWS Certified AI Business Strategist"],
      ["SAA-C03", "AWS Certified Solutions Architect – Associate"],
    ] as const) {
      assert.equal(buttons.filter(([, label]) => label?.includes(code) && label.includes(name)).length, 1);
    }
    assert.match(html, locale === "en" ? /Choose a certification/ : /Escolha uma certificação/);
    assert.match(html, locale === "en" ? /this browser.*Clear study history/ : /a este navegador.*Apagar histórico de estudo/);
  }
});


test("AIB-C01 lessons identify the language of the copy they render", async (t) => {
  const loader = jsxLoader(new URL("../src/components/LearnView.tsx", import.meta.url));
  const { LearnView } = await import("../src/components/LearnView.tsx").finally(() => loader.deregister());
  const certification = certificationById("aib-c01");
  const source = learnerContent(AIB_CONTENT);
  const cases = [
    {
      locale: "pt-BR", title: "Fundamentos e letramento em IA",
      unit: "Conceitos de IA para o contexto de negócios",
      navLabel: "Fundamentos e letramento em IA seções teóricas",
      sectionLang: "pt-BR", content: localizeContentSections(source, "pt-BR"),
    },
    {
      locale: "en", title: "AI Fundamentals and Literacy",
      unit: "AI concepts in business language",
      navLabel: "AI Fundamentals and Literacy theory sections",
      sectionLang: "en", content: localizeContentSections(source, "en"),
    },
    {
      locale: "pt-BR", title: "AI Fundamentals and Literacy",
      unit: "AI concepts in business language",
      navLabel: "Fundamentos e letramento em IA seções teóricas",
      sectionLang: "en", content: source.map((section) => ({ ...section, id: `${section.id}-untranslated` })),
    },
  ] as const;

  for (const { locale, title, unit, navLabel, sectionLang, content } of cases) {
    const html = renderToStaticMarkup(createElement(LearnView, {
      content, certification, locale, onSelectedDomainChange() {},
    }));
    const tabTitle = locale === "pt-BR" ? "Fundamentos e letramento em IA" : "AI Fundamentals and Literacy";
    await t.test(`${locale} tab labels with ${sectionLang} lesson copy`, () => {
      assert.ok(html.includes(`<span class="domain-tab-title" lang="${locale}">${tabTitle}</span>`));
    });
    await t.test(`${locale} section text with ${sectionLang} lesson copy`, () => {
      assert.ok(html.includes(`<h2 lang="${sectionLang}">${title}</h2>`));
      assert.ok(html.includes(`id="aib-c01-1-1" class="theory-card" lang="${sectionLang}">`));
      assert.ok(html.includes(`<h3>${unit}</h3>`));
    });
    await t.test(`${locale} theory navigation with ${sectionLang} lesson copy`, () => {
      assert.match(html, new RegExp(`<nav(?=[^>]*lang="${locale}")(?=[^>]*aria-label="${navLabel}")[^>]*>`));
      assert.match(html, new RegExp(`<a(?=[^>]*lang="${sectionLang}")(?=[^>]*href="#aib-c01-1-1")[^>]*>1\\. ${unit}</a>`));
    });
  }
});

test("community attribution stays in About and project documentation, outside sessions", () => {
  const session = readFileSync(resolve("src/components/SessionView.tsx"), "utf8");
  const shell = readFileSync(resolve("src/components/Shell.tsx"), "utf8");
  const readme = readFileSync(resolve("README.md"), "utf8");
  assert.doesNotMatch(session, /question-source-attribution|session-source/);
  for (const text of [shell, readme]) {
    assert.match(text, /zghanw/);
    assert.match(text, /MIT License|MIT-licensed/);
  }
});
