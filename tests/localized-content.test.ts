import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import liteAifTranslations from "../src/localization/lite-aif-questions.pt-BR.json" with { type: "json" };
import generatedAifTranslations from "../src/localization/generated/cloudcertprep-aif-c01.pt-BR.json" with { type: "json" };
import generatedClfTranslations from "../src/localization/generated/cloudcertprep-clf-c02.pt-BR.json" with { type: "json" };
import { CONTENT_SECTIONS } from "../server/content.ts";
import { learnerContent } from "../server/learner-bootstrap.ts";
import { localizeContentSection, localizeContentSections, localizedDomainName, localizedDomainSummary } from "../src/localization/content.pt-BR.ts";
import { AIF_V11_QUESTIONS } from "../server/aif-v11-questions.ts";
import { hasLocalizedSafeQuestion, localizeSafeQuestion, registerGeneratedQuestionTranslations } from "../src/localization/questions.pt-BR.ts";
import { generatedQuestionTranslations } from "../src/localization/generated.ts";
import { AIB_CONTENT } from "../server/aib-content.ts";
import { certificationById } from "../shared/constants.ts";
import { CLF_CONTENT } from "../server/clf-content.ts";
import { SEEDED_QUESTIONS } from "../server/questions.ts";
import { CLOUDCERTPREP_COMMIT, cloudCertPrepQuestions } from "../server/cloudcertprep.ts";
import { LITE_AIF_CURRENT_SOURCE_REVISION, LITE_AIF_CURRENT_SOURCE_UPDATES } from "../src/localization/lite-aif-overrides.pt-BR.ts";

const learnerSections = learnerContent(CONTENT_SECTIONS);
const foundations = learnerSections.find((section) => section.id === "domain-1-foundations")!;

test("all Lite AIF-C01 question formats localize in the main bank without changing scoring identifiers", () => {
  const sourceQuestions = cloudCertPrepQuestions("aif-c01");
  const sourceByUpstreamId = new Map(sourceQuestions.map((question) => [question.provenance?.upstreamId, question]));
  assert.equal(Object.keys(liteAifTranslations).length, 65);
  assert.equal(LITE_AIF_CURRENT_SOURCE_REVISION, CLOUDCERTPREP_COMMIT);
  assert.deepEqual(Object.keys(LITE_AIF_CURRENT_SOURCE_UPDATES).sort(), [
    "aif-q008", "aif-q009", "aif-q011", "aif-q016", "aif-q025", "aif-q026", "aif-q028",
    "aif-q039", "aif-q040", "aif-q041", "aif-q046", "aif-q050", "aif-q053", "aif-q055",
    "aif-q057", "aif-q064", "aif-q074", "aif-q078", "aif-q080",
  ]);
  assert.ok(Object.values(liteAifTranslations).every((translation) => translation.status === "machine-draft"));

  for (const draftId of Object.keys(liteAifTranslations)) {
    const source = sourceByUpstreamId.get(draftId);
    assert.ok(source, `${draftId} exists in the main question bank`);
    const safeQuestion = {
      ...source,
      position: 0,
      flagged: false,
      response: null,
      confidence: null,
      feedback: {
        correct: false,
        correctAnswer: source.correctAnswer,
        explanation: source.explanation,
        distractorExplanations: source.distractorExplanations,
      },
    };
    const localized = localizeSafeQuestion(safeQuestion, "pt-BR");
    assert.equal(hasLocalizedSafeQuestion(safeQuestion), true, `${draftId} has PT-BR copy`);
    assert.notEqual(localized.stem, source.stem, `${draftId} stem is localized`);
    assert.notEqual(localized.feedback?.explanation, source.explanation, `${draftId} explanation is localized`);
    assert.deepEqual(localized.options.map((option) => option.id), source.options.map((option) => option.id));
    assert.deepEqual(localized.feedback?.correctAnswer, source.correctAnswer, `${draftId} scoring answer is unchanged`);
    assert.equal(localized.options.every((option) => option.text.trim().length > 0), true, `${draftId} has complete localized choices`);
    if (source.matchPrompts?.length) {
      assert.equal(localized.matchPrompts?.every((item) => item.text.trim().length > 0), true, `${draftId} matching prompts are present`);
      assert.equal(localized.matchChoices?.every((item) => item.text.trim().length > 0), true, `${draftId} matching choices are present`);
    }
  }

  const typeCounts = Object.keys(liteAifTranslations).reduce<Record<string, number>>((counts, id) => {
    const question = sourceByUpstreamId.get(id)!;
    counts[question.type] = (counts[question.type] ?? 0) + 1;
    return counts;
  }, {});
  assert.deepEqual(typeCounts, { multiple_choice: 61, multiple_response: 2, ordering: 1, matching: 1 });
});

test("all 1,599 current questions have source-aligned PT-BR copy without scoring changes", () => {
  registerGeneratedQuestionTranslations(generatedQuestionTranslations());
  const generated = {
    "aif-c01": generatedAifTranslations,
    "clf-c02": generatedClfTranslations,
  } as const;
  const domainCounts = { "aif-c01": 5, "clf-c02": 4 } as const;
  let importedTotal = 0;
  for (const certificationId of ["aif-c01", "clf-c02"] as const) {
    const questions = cloudCertPrepQuestions(certificationId);
    importedTotal += questions.length;
    const sourceById = new Map<string, Record<string, unknown>>();
    for (let domain = 1; domain <= domainCounts[certificationId]; domain += 1) {
      const rows = JSON.parse(readFileSync(resolve(process.cwd(), "vendor", "cloudcertprep", certificationId, `domain${domain}.json`), "utf8")) as Array<Record<string, unknown>>;
      rows.forEach((row) => sourceById.set(String(row.id), row));
    }
    assert.equal(Object.keys(generated[certificationId]).length, questions.length);
    for (const source of questions) {
      const upstreamId = source.provenance!.upstreamId;
      const raw = sourceById.get(upstreamId)!;
      const copy = generated[certificationId][upstreamId as keyof typeof generated[typeof certificationId]];
      assert.ok(copy, `${source.id} has generated PT-BR copy`);
      assert.equal(copy.status, "machine-draft");
      assert.equal(copy.sourceRevision, CLOUDCERTPREP_COMMIT);
      const expectedHash = createHash("sha256").update(JSON.stringify({
        question: raw.question,
        options: raw.options ?? {},
        targets: raw.targets ?? {},
        explanation: raw.explanation,
      })).digest("hex");
      assert.equal(copy.sourceHash, expectedHash, `${source.id} translation matches its current source text`);
      const safeQuestion = {
        ...source, position: 0, flagged: false, response: null, confidence: null,
        feedback: { correct: false, correctAnswer: source.correctAnswer, explanation: source.explanation, distractorExplanations: source.distractorExplanations },
      };
      const localized = localizeSafeQuestion(safeQuestion, "pt-BR");
      assert.equal(hasLocalizedSafeQuestion(safeQuestion), true);
      assert.ok(localized.stem.trim());
      assert.ok(localized.feedback?.explanation.trim());
      assert.deepEqual(localized.options.map((option) => option.id), source.options.map((option) => option.id));
      assert.deepEqual(localized.feedback?.correctAnswer, source.correctAnswer);
      assert.deepEqual(localized.matchPrompts?.map((item) => item.id), source.matchPrompts?.map((item) => item.id));
      assert.deepEqual(localized.matchChoices?.map((item) => item.id), source.matchChoices?.map((item) => item.id));
    }
  }
  assert.equal(importedTotal, 1_469);
  assert.equal(importedTotal + SEEDED_QUESTIONS.length, 1_599);
  assert.equal(SEEDED_QUESTIONS.every(hasLocalizedSafeQuestion), true);
});

test("SSE-S3 study question uses S3 read permission, not a KMS decrypt permission", () => {
  const question = cloudCertPrepQuestions("aif-c01").find((item) => item.provenance?.upstreamId === "aif-q009")!;
  assert.deepEqual(question.correctAnswer, ["C"]);
  assert.match(question.options.find((option) => option.id === "C")!.text, /read the S3 objects/);
  assert.match(question.explanation, /s3:GetObject/);
  assert.match(question.explanation, /no additional AWS KMS decrypt permission/);
  assert.ok(question.sources.some((source) => source.includes("troubleshoot-403-errors.html")));
  const localized = localizeSafeQuestion({
    ...question, position: 0, flagged: false, response: null, confidence: null,
    feedback: { correct: false, correctAnswer: question.correctAnswer, explanation: question.explanation, distractorExplanations: question.distractorExplanations },
  }, "pt-BR");
  assert.match(localized.stem, /SSE-S3/);
  assert.match(localized.options.find((option) => option.id === "C")!.text, /ler os objetos do S3/);
  assert.match(localized.feedback!.explanation, /s3:GetObject/);
  assert.deepEqual(localized.feedback!.correctAnswer, ["C"]);
});

test("PT-BR AIF-C01 foundations preserve the unit structure and exam-critical English anchors", () => {
  const localized = localizeContentSection(foundations, "pt-BR");
  assert.equal(localized.title, "Construa o vocabulário para tomar decisões sobre IA");
  assert.equal(localized.overview.length > 0, true);
  assert.equal(localized.topics.length, foundations.topics.length);
  assert.deepEqual(localized.theory.map((item) => item.id), foundations.theory.map((item) => item.id));
  assert.deepEqual(localized.theory.map((item) => item.paragraphs.length), foundations.theory.map((item) => item.paragraphs.length));
  assert.equal(localized.comparisons.length, foundations.comparisons.length);
  assert.equal(localized.traps.length, foundations.traps.length);
  assert.equal(localized.recall.length, foundations.recall.length);
  assert.match(localized.topics.join(" "), /classificação \(classification\).*regressão \(regression\).*agrupamento \(clustering\)/i);
  assert.match(localized.topics.join(" "), /acurácia \(accuracy\).*precisão \(precision\).*revocação \(recall\)/i);
  assert.match(localized.theory[1]!.paragraphs.join(" "), /subajuste \(underfitting\).*sobreajuste \(overfitting\)/i);
  assert.match(localized.theory[3]!.paragraphs.join(" "), /precisão \(precision\).*positivas.*revocação \(recall\).*positivos reais/i);
  assert.match(localized.comparisons.map((item) => item.label).join(" "), /Amazon SageMaker AI.*Amazon Bedrock.*Amazon Transcribe.*Amazon Polly/i);
  assert.equal(localizeContentSection(foundations, "en"), foundations);
  assert.equal(foundations.title, "Build the AI decision vocabulary");
});

test("only the reviewed AIF-C01 units are localized; other content remains explicit English", () => {
  const mapped = localizeContentSections(learnerSections, "pt-BR");
  const localized = mapped.find((section) => section.id === "domain-1-foundations")!;
  const genAi = mapped.find((section) => section.id === "domain-2-genai")!;
  const applications = mapped.find((section) => section.id === "domain-3-fm-applications")!;
  const responsibleAi = mapped.find((section) => section.id === "domain-4-responsible-ai")!;
  const security = mapped.find((section) => section.id === "domain-5-security")!;
  assert.equal(localized.title, "Construa o vocabulário para tomar decisões sobre IA");
  assert.equal(genAi.title, "Entenda como a IA generativa funciona");
  assert.match(genAi.topics.join(" "), /janela de contexto \(context window\).*incorporações \(embeddings\)/i);
  assert.match(genAi.comparisons.map((item) => item.label).join(" "), /geração aumentada via recuperação \(RAG\)/i);
  assert.equal(genAi.theory.length, 4);
  assert.equal(applications.title, "Projete aplicações eficazes com modelos de base (foundation models)");
  assert.match(applications.topics.join(" "), /RAG.*fine-tuning.*continued pre-training/i);
  assert.match(applications.theory[1]!.paragraphs.join(" "), /Amazon Bedrock Knowledge Bases.*embeddings/i);
  assert.match(applications.theory[3]!.paragraphs.join(" "), /ROUGE.*BLEU.*BERTScore/i);
  assert.equal(applications.theory.length, 4);
  assert.equal(responsibleAi.title, "Promova resultados responsáveis com IA");
  assert.match(responsibleAi.topics.join(" "), /equidade \(fairness\).*explicabilidade \(explainability\).*transparência \(transparency\)/i);
  assert.match(responsibleAi.theory[3]!.paragraphs.join(" "), /Amazon Bedrock Guardrails.*contextual grounding.*Amazon A2I/i);
  assert.equal(responsibleAi.theory.length, 4);
  assert.equal(security.title, "Proteja e governe soluções de IA");
  assert.match(security.topics.join(" "), /privilégio mínimo.*AWS KMS.*AWS PrivateLink/i);
  assert.match(security.theory[3]!.paragraphs.join(" "), /AWS Config.*CloudTrail.*AWS Audit Manager.*AWS Artifact/i);
  assert.equal(security.theory.length, 4);
  const notReviewed = { ...security, id: "unreviewed-section", title: "English fallback" };
  assert.equal(localizeContentSections([notReviewed], "pt-BR")[0]!.title, "English fallback");
});

test("PT-BR CLF-C02 outline preserves its structure and English exam terminology", () => {
  const clfSections = learnerContent(CLF_CONTENT);
  const translated = localizeContentSections(clfSections, "pt-BR");
  const expectedTitles = ["Conceitos de nuvem", "Segurança e conformidade", "Tecnologia e serviços de nuvem", "Faturamento, preços e suporte"];
  for (const [index, source] of clfSections.entries()) {
    const localized = translated[index]!;
    assert.equal(localized.title, expectedTitles[index]);
    assert.equal(localized.topics.length, source.topics.length);
    assert.equal(localized.theory.length, source.theory.length);
    assert.deepEqual(localized.theory.map((item) => item.id), source.theory.map((item) => item.id));
    assert.equal(localized.comparisons.length > 0, true);
    assert.equal(localized.traps.length, source.traps.length);
    assert.equal(localized.recall.length, source.recall.length);
    assert.equal(localized.theory.every((item) => item.paragraphs.every((paragraph) => paragraph.length > 0)), true);
  }
  assert.match(translated[1]!.topics.join(" "), /modelo de responsabilidade compartilhada.*IAM.*least privilege/i);
  assert.match(translated[2]!.topics.join(" "), /Regions.*Availability Zones.*AZs.*edge locations/i);
  assert.match(translated[3]!.topics.join(" "), /On-Demand.*Savings Plans.*Reserved Instances.*Spot/i);
  assert.deepEqual(localizeContentSections(clfSections, "en"), clfSections);
});

test("PT-BR AIB-C01 dashboard localizes all four domain labels and summaries", () => {
  const domains = certificationById("aib-c01").domains;
  const expected = [
    [/Fundamentos e letramento em IA/i, /IA generativa.*recursos da AWS/i],
    [/Estratégia de IA e geração de valor/i, /oportunidades.*ROI/i],
    [/Governança de IA e liderança em IA responsável/i, /riscos.*obrigações regulatórias/i],
    [/Prontidão organizacional, liderança e transformação com IA/i, /prontidão.*escala/i],
  ] as const;
  assert.equal(domains.length, expected.length);
  for (const [index, domain] of domains.entries()) {
    const [title, summary] = expected[index]!;
    assert.match(localizedDomainName("aib-c01", domain.id, domain.title), title);
    assert.match(localizedDomainSummary("aib-c01", domain.id, domain.summary), summary);
  }
});

test("PT-BR AIB-C01 lessons translate each unit without changing its structure or sources", () => {
  const sections = learnerContent(AIB_CONTENT);
  const localized = localizeContentSections(sections, "pt-BR");
  assert.deepEqual(localized.map(({ id }) => id), [
    "aib-c01-domain-1", "aib-c01-domain-2", "aib-c01-domain-3", "aib-c01-domain-4",
  ]);
  assert.deepEqual(localizeContentSections(sections, "en"), sections);

  const assertLocalized = (translated: string[], source: string[]) => {
    assert.equal(translated.length, source.length);
    for (const [index, value] of translated.entries()) {
      assert.ok(value.trim(), `Missing translation for: ${source[index]}`);
      assert.notEqual(value, source[index]);
    }
  };

  for (const [index, source] of sections.entries()) {
    const translated = localized[index]!;
    assert.equal(translated.certificationId, source.certificationId);
    assert.equal(translated.domainId, source.domainId);
    assert.deepEqual(translated.sources, source.sources);
    assertLocalized([translated.title, translated.overview], [source.title, source.overview]);
    assertLocalized(translated.topics, source.topics);
    assertLocalized(translated.comparisons.flatMap(({ label, value }) => [label, value]), source.comparisons.flatMap(({ label, value }) => [label, value]));
    assertLocalized(translated.traps, source.traps);
    assertLocalized(translated.recall, source.recall);
    assert.deepEqual(translated.theory.map(({ id }) => id), source.theory.map(({ id }) => id));

    for (const [unitIndex, unit] of source.theory.entries()) {
      const translatedUnit = translated.theory[unitIndex]!;
      assertLocalized([translatedUnit.title, translatedUnit.summary, translatedUnit.examFocus], [unit.title, unit.summary, unit.examFocus]);
      assertLocalized(translatedUnit.paragraphs, unit.paragraphs);
      assertLocalized(translatedUnit.keyPoints, unit.keyPoints);
    }
  }

  assert.match(localized[0]!.theory[1]!.paragraphs.join(" "), /modelo de base \(foundation model\).*ajuste fino \(fine-tuning\)/i);
  assert.match(localized[0]!.theory[2]!.paragraphs.join(" "), /Amazon Bedrock.*Amazon SageMaker AI.*Amazon Quick/);
  assert.match(localized[3]!.theory[0]!.paragraphs.join(" "), /AWS Cloud Adoption Framework/);
});

test("PT-BR dashboard domain summaries are translated while preserving exam vocabulary", () => {
  assert.match(localizedDomainSummary("aif-c01", 1, "fallback"), /métodos de aprendizado.*serviços gerenciados de IA da AWS/i);
  assert.match(localizedDomainSummary("aif-c01", 2, "fallback"), /modelos de base \(foundation models\).*embeddings/i);
  assert.match(localizedDomainSummary("clf-c02", 2, "fallback"), /responsabilidade compartilhada.*IAM.*conformidade/i);
  assert.match(localizedDomainSummary("clf-c02", 4, "fallback"), /ferramentas de custos.*planos de suporte/i);
  assert.equal(localizedDomainSummary("unknown", 1, "fallback"), "fallback");
});

test("the focused AIF-C01 PT-BR question pack translates every stem and choice without changing scoring IDs", () => {
  assert.equal(AIF_V11_QUESTIONS.length, 17);
  for (const source of AIF_V11_QUESTIONS) {
    const { correctAnswer, distractorExplanations, ...publicQuestion } = source;
    const safeQuestion = {
      ...publicQuestion,
      position: 0,
      flagged: false,
      response: null,
      confidence: null,
      feedback: { correct: false, correctAnswer, explanation: source.explanation, distractorExplanations },
    };
    assert.equal(hasLocalizedSafeQuestion(safeQuestion), true, `${source.id} has a reviewed translation`);
    const translated = localizeSafeQuestion(safeQuestion, "pt-BR");
    assert.notEqual(translated.stem, source.stem, `${source.id} stem translated`);
    assert.equal(translated.options.length, source.options.length);
    assert.deepEqual(translated.options.map((option) => option.id), source.options.map((option) => option.id));
    assert.deepEqual(translated.feedback?.correctAnswer, correctAnswer);
    assert.notEqual(translated.feedback?.explanation, source.explanation, `${source.id} rationale translated`);
  }
});

test("the complete built-in AIF-C01 domain-one question set is localized without changing scoring", () => {
  const questions = SEEDED_QUESTIONS.filter((item) => item.domainId === 1);
  assert.equal(questions.length, 26);
  for (const source of questions) {
    const { correctAnswer, distractorExplanations, ...publicQuestion } = source;
    const safeQuestion = {
      ...publicQuestion,
      position: 0,
      flagged: false,
      response: null,
      confidence: null,
      feedback: { correct: false, correctAnswer, explanation: source.explanation, distractorExplanations },
    };
    assert.equal(hasLocalizedSafeQuestion(safeQuestion), true, `${source.id} is localized`);
    const translated = localizeSafeQuestion(safeQuestion, "pt-BR");
    assert.notEqual(translated.stem, source.stem, `${source.id} stem translated`);
    assert.deepEqual(translated.options.map((option) => option.id), source.options.map((option) => option.id));
    assert.equal(translated.options.every((option, index) => option.text !== source.options[index]?.text), true, `${source.id} options translated`);
    assert.notEqual(translated.feedback?.explanation, source.explanation, `${source.id} rationale translated`);
    assert.deepEqual(translated.feedback?.correctAnswer, correctAnswer);
    if (source.matchPrompts?.length) {
      assert.deepEqual(translated.matchPrompts?.map((item) => item.id), source.matchPrompts.map((item) => item.id));
      assert.equal(translated.matchPrompts?.every((item, index) => item.text !== source.matchPrompts?.[index]?.text || item.text === "Token"), true, `${source.id} matching prompts translated; identical Portuguese/English terms remain unchanged`);
      assert.equal(translated.matchChoices?.every((item, index) => item.text !== source.matchChoices?.[index]?.text), true, `${source.id} matching choices translated`);
    }
  }
});

test("the complete built-in AIF-C01 domain-two question set preserves tricky English exam terms", () => {
  const questions = SEEDED_QUESTIONS.filter((item) => item.domainId === 2);
  assert.equal(questions.length, 30);
  for (const source of questions) {
    const { correctAnswer, distractorExplanations, ...publicQuestion } = source;
    const safeQuestion = {
      ...publicQuestion,
      position: 0,
      flagged: false,
      response: null,
      confidence: null,
      feedback: { correct: false, correctAnswer, explanation: source.explanation, distractorExplanations },
    };
    assert.equal(hasLocalizedSafeQuestion(safeQuestion), true, `${source.id} is localized`);
    const translated = localizeSafeQuestion(safeQuestion, "pt-BR");
    assert.notEqual(translated.stem, source.stem, `${source.id} stem translated`);
    assert.deepEqual(translated.options.map((option) => option.id), source.options.map((option) => option.id));
    assert.equal(translated.options.every((option, index) => option.text !== source.options[index]?.text), true, `${source.id} options translated`);
    assert.notEqual(translated.feedback?.explanation, source.explanation, `${source.id} rationale translated`);
    assert.deepEqual(translated.feedback?.correctAnswer, correctAnswer);
    if (source.matchPrompts?.length) {
      assert.deepEqual(translated.matchPrompts?.map((item) => item.id), source.matchPrompts.map((item) => item.id));
      assert.equal(translated.matchPrompts?.every((item, index) => item.text !== source.matchPrompts?.[index]?.text || item.text === "Token"), true, `${source.id} matching prompts translated; identical Portuguese/English terms remain unchanged`);
      assert.equal(translated.matchChoices?.every((item, index) => item.text !== source.matchChoices?.[index]?.text), true, `${source.id} matching choices translated`);
    }
  }
  const translated = questions.map((source) => localizeSafeQuestion({
    ...source,
    position: 0,
    flagged: false,
    response: null,
    confidence: null,
    feedback: { correct: false, correctAnswer: source.correctAnswer, explanation: source.explanation, distractorExplanations: source.distractorExplanations },
  }, "pt-BR"));
  const visibleCopy = translated.map((question) => `${question.stem} ${question.options.map((option) => option.text).join(" ")} ${question.feedback?.explanation}`).join(" ");
  assert.match(visibleCopy, /Representação vetorial \(Embedding\)/);
  assert.match(visibleCopy, /Janela de contexto \(Context window\)/);
  assert.match(visibleCopy, /Temperatura \(Temperature\)/);
  assert.match(visibleCopy, /Protocolo MCP \(Model Context Protocol\)/);
  assert.match(visibleCopy, /falsas|falsa|não tem apoio em evidências/);
});

test("the complete built-in AIF-C01 domain-three question set distinguishes RAG, prompts, and model adaptation", () => {
  const questions = SEEDED_QUESTIONS.filter((item) => item.domainId === 3);
  assert.equal(questions.length, 34);
  for (const source of questions) {
    const { correctAnswer, distractorExplanations, ...publicQuestion } = source;
    const safeQuestion = {
      ...publicQuestion,
      position: 0,
      flagged: false,
      response: null,
      confidence: null,
      feedback: { correct: false, correctAnswer, explanation: source.explanation, distractorExplanations },
    };
    assert.equal(hasLocalizedSafeQuestion(safeQuestion), true, `${source.id} is localized`);
    const translated = localizeSafeQuestion(safeQuestion, "pt-BR");
    assert.notEqual(translated.stem, source.stem, `${source.id} stem translated`);
    assert.deepEqual(translated.options.map((option) => option.id), source.options.map((option) => option.id));
    assert.equal(translated.options.every((option, index) => option.text !== source.options[index]?.text), true, `${source.id} options translated`);
    assert.notEqual(translated.feedback?.explanation, source.explanation, `${source.id} rationale translated`);
    assert.deepEqual(translated.feedback?.correctAnswer, correctAnswer);
    if (source.matchPrompts?.length) {
      assert.deepEqual(translated.matchPrompts?.map((item) => item.id), source.matchPrompts.map((item) => item.id));
      assert.equal(translated.matchPrompts?.every((item, index) => item.text !== source.matchPrompts?.[index]?.text), true, `${source.id} matching prompts translated`);
      assert.equal(translated.matchChoices?.every((item, index) => item.text !== source.matchChoices?.[index]?.text), true, `${source.id} matching choices translated`);
    }
  }
  const byId = (id: string) => {
    const source = questions.find((item) => item.id === id)!;
    return localizeSafeQuestion({ ...source, position: 0, flagged: false, response: null, confidence: null }, "pt-BR");
  };
  assert.match(JSON.stringify(byId("aif-d3-002-a")), /RAG.*inferência|inferência.*RAG/);
  assert.match(JSON.stringify(byId("aif-d3-012-a")), /Ajuste fino \(Fine-tuning\).*atualiza os pesos/i);
  assert.match(JSON.stringify(byId("aif-d3-013-a")), /Pré-treinamento contínuo.*dados não rotulados/i);
  assert.match(JSON.stringify(byId("aif-d3-014-a")), /Avaliação humana.*métricas automatizadas/i);
});

test("the complete built-in AIF-C01 responsible-AI and security question sets preserve meaning and scoring", () => {
  for (const [domainId, expectedCount] of [[4, 20], [5, 20]] as const) {
    const questions = SEEDED_QUESTIONS.filter((item) => item.domainId === domainId);
    assert.equal(questions.length, expectedCount);
    for (const source of questions) {
      const { correctAnswer, distractorExplanations, ...publicQuestion } = source;
      const safeQuestion = {
        ...publicQuestion,
        position: 0,
        flagged: false,
        response: null,
        confidence: null,
        feedback: { correct: false, correctAnswer, explanation: source.explanation, distractorExplanations },
      };
      assert.equal(hasLocalizedSafeQuestion(safeQuestion), true, `${source.id} is localized`);
      const translated = localizeSafeQuestion(safeQuestion, "pt-BR");
      assert.notEqual(translated.stem, source.stem, `${source.id} stem translated`);
      assert.deepEqual(translated.options.map((option) => option.id), source.options.map((option) => option.id));
      assert.equal(translated.options.every((option, index) => option.text !== source.options[index]?.text), true, `${source.id} options translated`);
      assert.notEqual(translated.feedback?.explanation, source.explanation, `${source.id} rationale translated`);
      assert.deepEqual(translated.feedback?.correctAnswer, correctAnswer);
      if (source.matchPrompts?.length) {
        assert.deepEqual(translated.matchPrompts?.map((item) => item.id), source.matchPrompts.map((item) => item.id));
        assert.equal(translated.matchPrompts?.every((item, index) => item.text !== source.matchPrompts?.[index]?.text || /^(Amazon|AWS)\b/.test(item.text)), true, `${source.id} matching prompts translated or retain an official service name`);
        assert.equal(translated.matchChoices?.every((item, index) => item.text !== source.matchChoices?.[index]?.text), true, `${source.id} matching choices translated`);
      }
    }
  }
  const translated = SEEDED_QUESTIONS.filter((source) => source.domainId >= 4).map((source) =>
    localizeSafeQuestion({ ...source, position: 0, flagged: false, response: null, confidence: null }, "pt-BR"),
  );
  const visibleCopy = JSON.stringify(translated);
  assert.match(visibleCopy, /Equidade \(Fairness\).*Explicabilidade \(Explainability\)/s);
  assert.match(visibleCopy, /Amazon SageMaker Clarify.*Guardrails do Amazon Bedrock/s);
  assert.match(visibleCopy, /privilégio mínimo.*AWS Key Management Service/s);
  assert.match(visibleCopy, /responsabilidade compartilhada.*controles contra alucinações/is);
});

test("reviewed imported AIF-C01 translations preserve source IDs, answer keys, and exam terminology", () => {
  const imported = cloudCertPrepQuestions("aif-c01");
  const reviewedIds = ["aif-q004", "aif-q006", "aif-q007", "aif-q013", "aif-q014", "aif-q015", "aif-q017", "aif-q019", "aif-q023", "aif-q029", "aif-q030", "aif-q038", "aif-q047", "aif-q049", "aif-q061", "aif-q066", "aif-q067", "aif-q083", "aif-q086", "aif-q091", "aif-q095", "aif-q126", "aif-q229", "aif-q393", "aif-q394"];
  const questions = reviewedIds.map((id) => imported.find((item) => item.provenance?.upstreamId === id)!);
  assert.equal(questions.every(Boolean), true);
  for (const source of questions) {
    const { correctAnswer, distractorExplanations, ...publicQuestion } = source;
    const safeQuestion = {
      ...publicQuestion,
      position: 0,
      flagged: false,
      response: null,
      confidence: null,
      feedback: { correct: false, correctAnswer, explanation: source.explanation, distractorExplanations },
    };
    assert.equal(hasLocalizedSafeQuestion(safeQuestion), true, `${source.id} is reviewed`);
    const translated = localizeSafeQuestion(safeQuestion, "pt-BR");
    assert.notEqual(translated.stem, source.stem);
    assert.deepEqual(translated.options.map((option) => option.id), source.options.map((option) => option.id));
    assert.ok(translated.options.every((option, index) => option.text !== source.options[index]?.text || /^(Amazon|AWS)\b/.test(option.text)));
    assert.deepEqual(translated.feedback?.correctAnswer, correctAnswer);
    assert.notEqual(translated.feedback?.explanation, source.explanation);
    assert.deepEqual(translated.provenance, source.provenance);
  }
  const translated = questions.map((source) => localizeSafeQuestion({
    ...source,
    position: 0,
    flagged: false,
    response: null,
    confidence: null,
    feedback: { correct: false, correctAnswer: source.correctAnswer, explanation: source.explanation, distractorExplanations: source.distractorExplanations },
  }, "pt-BR"));
  const visibleCopy = translated.map((question) => `${question.stem} ${question.options.map((option) => option.text).join(" ")} ${question.feedback?.explanation}`).join(" ");
  assert.match(visibleCopy, /acurácia \(accuracy\)/i);
  assert.match(visibleCopy, /Inferência assíncrona \(Asynchronous Inference\)/);
  assert.match(visibleCopy, /aprendizado por transferência \(transfer learning\)/i);
  assert.match(visibleCopy, /janela de contexto \(context window\)/i);
  assert.match(visibleCopy, /pares de prompt e conclusão/is);
  assert.match(visibleCopy, /base de conhecimento do Amazon Bedrock.*RAG/is);
  assert.match(visibleCopy, /instruções de sistema.*prompt injection/is);
  assert.match(visibleCopy, /extração do template de prompt.*instruções de sistema/is);
  assert.match(visibleCopy, /Prompting adversarial.*ataques/is);
  assert.match(visibleCopy, /Amazon Bedrock Guardrails.*Amazon CloudWatch/is);
  assert.match(visibleCopy, /conjuntos de dados de benchmark.*viés e equidade/is);
  assert.match(visibleCopy, /disparidades entre grupos.*transparência/is);
  assert.match(visibleCopy, /Amazon SageMaker Model Cards.*auditar/is);
  assert.match(visibleCopy, /treinar do zero.*MAIOR responsabilidade/is);
  assert.match(visibleCopy, /AWS PrivateLink.*internet pública/is);
  assert.match(visibleCopy, /registro de invocações de modelos no Amazon Bedrock.*dados de entrada e saída/is);
  assert.match(visibleCopy, /função de serviço personalizada.*princípio do privilégio mínimo/is);
  assert.match(visibleCopy, /residência dos dados \(data residency\).*país/is);
  assert.match(visibleCopy, /Amazon Bedrock Guardrails.*fundamentação contextual/is);
  assert.match(visibleCopy, /Amazon Bedrock AgentCore Identity.*identidade distinta/is);
  assert.match(visibleCopy, /fundamentação por RAG.*documentos aprovados/is);
});

test("reviewed imported CLF-C02 translations preserve Region, reliability, and elasticity distinctions", () => {
  const imported = cloudCertPrepQuestions("clf-c02");
  const reviewedIds = ["q003", "q004", "q005", "q010", "q013", "q015", "q019", "q020", "q022", "q028", "q029", "q035", "q036", "q042", "q043", "q052", "q058", "q062", "q070", "q080", "q082", "q083", "q099", "q143"];
  const questions = reviewedIds.map((id) => imported.find((item) => item.provenance?.upstreamId === id)!);
  for (const source of questions) {
    const { correctAnswer, distractorExplanations, ...publicQuestion } = source;
    const safeQuestion = {
      ...publicQuestion,
      position: 0,
      flagged: false,
      response: null,
      confidence: null,
      feedback: { correct: false, correctAnswer, explanation: source.explanation, distractorExplanations },
    };
    assert.equal(hasLocalizedSafeQuestion(safeQuestion), true, `${source.id} is reviewed`);
    const translated = localizeSafeQuestion(safeQuestion, "pt-BR");
    assert.notEqual(translated.stem, source.stem);
    assert.deepEqual(translated.options.map((option) => option.id), source.options.map((option) => option.id));
    assert.ok(translated.options.every((option, index) => option.text !== source.options[index]?.text || /^(Amazon|AWS)\b/.test(option.text)));
    assert.deepEqual(translated.feedback?.correctAnswer, correctAnswer);
    assert.notEqual(translated.feedback?.explanation, source.explanation);
    assert.deepEqual(translated.provenance, source.provenance);
  }
  const translated = questions.map((source) => localizeSafeQuestion({
    ...source,
    position: 0,
    flagged: false,
    response: null,
    confidence: null,
    feedback: { correct: false, correctAnswer: source.correctAnswer, explanation: source.explanation, distractorExplanations: source.distractorExplanations },
  }, "pt-BR"));
  const visibleCopy = translated.map((question) => `${question.stem} ${question.options.map((option) => option.text).join(" ")} ${question.feedback?.explanation}`).join(" ");
  assert.match(visibleCopy, /confiabilidade.*capacidade de se recuperar rapidamente de falhas/is);
  assert.match(visibleCopy, /Região dos EUA/i);
  assert.match(visibleCopy, /alta latência/i);
  assert.match(visibleCopy, /elasticidade \(elasticity\)/i);
  assert.match(visibleCopy, /modelo de responsabilidade compartilhada.*conforme o tipo de serviço/is);
  assert.match(visibleCopy, /privilégio mínimo.*permissões necessárias/is);
  assert.match(visibleCopy, /Amazon Macie.*classificar.*Amazon S3/is);
  assert.match(visibleCopy, /AWS CloudTrail.*quem executou cada ação/is);
  assert.match(visibleCopy, /chaves de acesso.*AWS CLI/is);
  assert.match(visibleCopy, /dispositivos de infraestrutura.*responsabilidade da AWS/is);
  assert.match(visibleCopy, /desacoplar.*uma falha não afete.*resiliência/is);
  assert.match(visibleCopy, /elasticidade \(elasticity\).*desacoplamento/is);
  assert.match(visibleCopy, /Availability Zones.*projetar para falhas/is);
  assert.match(visibleCopy, /várias Regiões da AWS.*Availability Zones.*dentro de uma Região/is);
  assert.match(visibleCopy, /sem compromisso de longo prazo nem interrupções/is);
  assert.match(visibleCopy, /Instâncias Spot.*interrupções são aceitáveis/is);
  assert.match(visibleCopy, /RI Standard de três anos com pagamento integral antecipado.*maior desconto/is);
  assert.match(visibleCopy, /AWS CloudFormation.*infraestrutura como código/is);
  assert.match(visibleCopy, /Amazon ElastiCache.*cache em memória/is);
  assert.match(visibleCopy, /CloudWatch.*AWS Budgets.*limite/is);
  assert.match(visibleCopy, /etiquetas de alocação de custos.*nível granular/is);
  assert.match(visibleCopy, /AWS Cost Explorer.*distribuição dos gastos/is);
  assert.match(visibleCopy, /AWS Pricing Calculator.*estimar seus custos/is);
  assert.match(visibleCopy, /AWS Trusted Advisor.*otimização de custos/is);
});

test("question localization is opt-in and leaves unreviewed question text explicit in English", () => {
  const { correctAnswer: _answer, distractorExplanations: _distractors, ...publicQuestion } = AIF_V11_QUESTIONS[0]!;
  const safeQuestion = { ...publicQuestion, position: 0, flagged: false, response: null, confidence: null };
  assert.equal(localizeSafeQuestion(safeQuestion, "en"), safeQuestion);
  const unreviewed = { ...safeQuestion, id: "cloudcertprep:unreviewed-question" };
  assert.equal(localizeSafeQuestion(unreviewed, "pt-BR"), unreviewed);
  assert.equal(hasLocalizedSafeQuestion(unreviewed), false);
});
