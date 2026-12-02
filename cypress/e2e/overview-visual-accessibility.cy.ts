type Atmosphere = "day" | "dusk" | "night";
type Overview = "Home" | "Learn" | "Practice" | "Simulation" | "Results";

const views: Overview[] = ["Home", "Learn", "Practice", "Simulation", "Results"];
const atmospheres: Atmosphere[] = ["day", "dusk", "night"];
const languageSwitch = ".main-toolbar .language-switch";

function visit(atmosphere: Atmosphere, focusMode = false) {
  cy.visit("/", {
    onBeforeLoad(window) {
      window.localStorage.setItem("cloud-certification-lab:atmosphere", atmosphere);
      window.localStorage.setItem("cloud-certification-lab:focus-mode", String(focusMode));
    },
  });
  cy.get(".app-shell").should("have.class", `atmosphere-${atmosphere}`);
  cy.contains("h1", /Ready when you are|Continue where you left off/).should("be.visible");
}

function contrastRatio(foreground: string, background: string) {
  const rgb = (value: string) => value.match(/\d+(?:\.\d+)?/g)?.slice(0, 3).map(Number);
  const toLuminance = (channels: number[]) => {
    const linear = channels.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return (0.2126 * linear[0]) + (0.7152 * linear[1]) + (0.0722 * linear[2]);
  };
  const fg = rgb(foreground);
  const bg = rgb(background);
  if (!fg || !bg) throw new Error(`Expected RGB colors, received ${foreground} on ${background}`);
  const [lighter, darker] = [toLuminance(fg), toLuminance(bg)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

function checkFocusIndicatorAgainstSky(element: HTMLElement) {
  expect(element.matches(":focus-visible")).to.equal(true);
  const { outlineColor, outlineStyle, outlineWidth, boxShadow } = getComputedStyle(element);
  const sky = element.ownerDocument.querySelector(".sky-canvas")!;
  const skyColors = getComputedStyle(sky, "::before").backgroundImage.match(/rgb\([^)]+\)/g) ?? [];
  const indicatorColors = [outlineColor, ...(boxShadow.match(/rgb\([^)]+\)/g) ?? [])];

  expect(outlineStyle).to.equal("solid");
  expect(parseFloat(outlineWidth)).to.be.at.least(2);
  expect(skyColors).to.have.length(3);
  for (const background of skyColors) {
    const contrast = Math.max(...indicatorColors.map((color) => contrastRatio(color, background)));
    expect(contrast, `${element.tagName} focus indicator on ${background}`).to.be.at.least(3);
  }
}

function nearestSolidBackground(element: Element) {
  let current: Element | null = element;
  while (current) {
    const background = getComputedStyle(current).backgroundColor;
    if (!background.includes("rgba(0, 0, 0, 0)") && !background.includes("rgba(0,0,0,0)") && background !== "transparent") return background;
    current = current.parentElement;
  }
  throw new Error("No solid background found for contrast check");
}

function checkNightReadingSurfaces() {
  const selectors = [
    ".lesson", ".lesson-layout aside", ".theory-card > header", ".theory-copy p", ".theory-key-points",
    ".callout", ".metric", ".domain-card", ".jump-back-grid button", ".setup-card", ".result-hero",
    ".certification-card", ".certification-summary", ".home-disclosures p",
  ].join(", ");
  cy.get("body").then(($body) => {
    Cypress.$($body).find(selectors).filter(":visible").each((_, element) => {
      const style = getComputedStyle(element);
      expect(style.color, `${element.className || element.tagName} must not inherit body black`).not.equal("rgb(32, 38, 41)");
      expect(contrastRatio(style.color, nearestSolidBackground(element)), `${element.className || element.tagName} contrast`).to.be.at.least(4.5);
    });
  });
}

function checkFocusReadingText() {
  cy.get("body").then(($body) => {
    Cypress.$($body).find("main h1, main h2, main p, .domain-tabs button, .theory-heading nav a").filter(":visible").each((_, element) => {
      const style = getComputedStyle(element);
      expect(contrastRatio(style.color, nearestSolidBackground(element)), `${element.tagName} focus-mode contrast`).to.be.at.least(4.5);
      expect(style.textShadow, `${element.tagName} should not rely on atmospheric text shadow in Focus mode`).to.equal("none");
    });
  });
}

function checkAccessibility() {
  cy.injectAxe();
  cy.checkA11y(undefined, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } }, (violations) => {
    if (!violations.length) return;
    throw new Error(violations.map((violation) => `${violation.id}: ${violation.help} (${violation.nodes.map((node) => node.target.join(" ")).join(", ")})`).join("\n"));
  });
}

describe("overview visual and accessibility gate", () => {
  for (const [id, code, firstDomain] of [
    ["clf-c02", "CLF-C02", "Cloud Concepts"],
    ["aif-c01", "AIF-C01", "Fundamentals of AI and ML"],
    ["aib-c01", "AIB-C01", "AI Fundamentals and Literacy"],
  ]) {
    it(`opens the ${code} guest study overview by keyboard`, () => {
      cy.viewport(390, 844);
      visit("day");
      const startingCertification = id === "aif-c01" ? "clf-c02" : "aif-c01";
      cy.get('select[aria-label="Certification"]').select(startingCertification).should("have.value", startingCertification);
      cy.document().its("documentElement.scrollWidth").should("be.lte", 390);
      cy.get(".certification-card").should("have.length", 3).then(($cards) => {
        const bounds = Array.from($cards, (card) => card.getBoundingClientRect());
        expect(new Set(bounds.map(({ width, left }) => `${width} ${left}`)).size).to.equal(1);
        expect(bounds[1].top).to.be.greaterThan(bounds[0].bottom);
        expect(bounds[2].top).to.be.greaterThan(bounds[1].bottom);
      });

      cy.contains("button.certification-card", code).focus();
      cy.press(Cypress.Keyboard.Keys.SPACE);
      cy.focused().should("match", "h2").and("contain.text", code);
      cy.get('select[aria-label="Certification"]').should("have.value", id);
      cy.get(".domain-card").first().should("contain.text", firstDomain);
      cy.get(".jump-back-grid").contains("button", "Practice").click();
      cy.contains("h1", "Shape a focused retrieval session.").should("be.visible");
      cy.get(".check-card").first().should("contain.text", firstDomain);
      cy.get('select[aria-label="Certification"]').should("have.value", id);
    });
  }

  for (const atmosphere of atmospheres) {
    it(`shows a contrasting chooser focus indicator in the ${atmosphere} atmosphere`, () => {
      visit(atmosphere);
      cy.contains("button.certification-card", "CLF-C02").focus();
      cy.focused().should("have.class", "certification-card").should(($button) => {
        checkFocusIndicatorAgainstSky($button[0]);
      });
      cy.press(Cypress.Keyboard.Keys.SPACE);
      cy.focused().should("have.class", "study-overview-heading").should(($heading) => {
        checkFocusIndicatorAgainstSky($heading[0]);
      });
    });
  }

  it("keeps both keyboard focus ring colors on a hovered study action at night", () => {
    visit("night");
    cy.contains("button.certification-card", "CLF-C02").focus();
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.focused().should("have.class", "study-overview-heading");

    const practiceAction = () => cy.get(".jump-back-grid").contains("button", "Practice");
    practiceAction().then(($button) => {
      const button = $button[0];
      button.scrollIntoView({ block: "center" });
      const { fromElViewport: { x, y } } = Cypress.dom.getElementCoordinatesByPosition(button);
      const iframe = window.top!.document.querySelector<HTMLIFrameElement>("#aut-iframes-container iframe")!;
      const frame = iframe.getBoundingClientRect();
      // Move the native pointer because dispatched DOM events do not set CSS :hover.
      return Cypress.automation("remote:debugger:protocol", {
        command: "Input.dispatchMouseEvent",
        params: {
          type: "mouseMoved",
          x: frame.left + x * frame.width / iframe.clientWidth,
          y: frame.top + y * frame.height / iframe.clientHeight,
        },
      });
    });
    practiceAction().should(($button) => expect($button[0].matches(":hover")).to.equal(true));

    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should("contain.text", "Practice").should(($button) => {
      const button = $button[0];
      expect(button.matches(".jump-back-grid button:hover:focus-visible")).to.equal(true);
      const { outlineColor, boxShadow } = getComputedStyle(button);
      expect(outlineColor).to.equal("rgb(15, 38, 58)");
      expect(boxShadow).to.include("rgb(255, 255, 255)");
    });
  });

  it("practices the result's certification and domain when another track is selected", () => {
    const origin = new URL(Cypress.config("baseUrl") as string).origin;
    const input = { mode: "practice", certificationId: "clf-c02", domainIds: [1], questionCount: 10, timed: false };
    cy.request("GET", "/api/bootstrap").then(({ headers }) => {
      const cookie = (headers["set-cookie"] as unknown as string[])[0].split(";")[0];
      cy.request({ method: "POST", url: "/api/attempts", headers: { origin, cookie }, body: input }).then(({ body: attempt }) => {
        cy.request({ method: "POST", url: `/api/attempts/${attempt.id}/submit`, headers: { origin, cookie } });
      });
    });

    visit("day");
    cy.contains("button.certification-card", "AIB-C01").click();
    cy.get('select[aria-label="Certification"]').should("have.value", "aib-c01");
    cy.get(".jump-back-grid").contains("button", "Review results").click();
    cy.get(".domain-results article").contains("Cloud Concepts").closest("article")
      .contains("button", "Practice this domain").click();
    cy.get('select[aria-label="Certification"]').should("have.value", "clf-c02");
    cy.get(".check-card").filter(":has(input:checked)").should("have.length", 1).and("contain.text", "Cloud Concepts");

    cy.intercept("POST", "/api/attempts").as("startDomainPractice");
    cy.contains("button", "Start practice").click();
    cy.wait("@startDomainPractice").its("request.body").should("include", { mode: "practice", certificationId: "clf-c02" });
    cy.get("@startDomainPractice").its("request.body.domainIds").should("deep.equal", [1]);
  });

  it("keeps English as the default and offers persistent Portuguese throughout the app", () => {
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get("html").should("have.attr", "lang", "en");
    cy.get(languageSwitch).should("have.attr", "data-locale", "en");
    cy.contains("h1", "Ready when you are.").should("be.visible");
    cy.get(".jump-back-grid").contains("button", "Review results").should("contain.text", "across all certifications");
    cy.get(".certification-card").should("have.length", 3).then(($cards) => {
      const bounds = Array.from($cards, (card) => card.getBoundingClientRect());
      expect(new Set(bounds.map(({ top, height }) => `${top} ${height}`)).size).to.equal(1);
      expect(Math.max(...bounds.map(({ width }) => width)) - Math.min(...bounds.map(({ width }) => width))).to.be.lessThan(1);
    });

    cy.get(languageSwitch).click();
    cy.get("html").should("have.attr", "lang", "pt-BR");
    cy.get(languageSwitch).should("have.attr", "data-locale", "pt-BR");
    cy.contains("h1", "Pronto para começar?").should("be.visible");
    cy.get(".app-shell").should("have.length", 1);
    cy.get(".sidebar").should("have.length", 1);
    cy.get(".main-toolbar").should("have.length", 1);
    cy.get(".home-intro").should("have.length", 1);
    cy.get(".jump-back-grid").should("have.length", 1);
    cy.get(".jump-back-grid").contains("button", "Revisar resultados").should("contain.text", "de todas as certificações");
    cy.get(".metric-grid").should("have.length", 1);
    cy.get("main > .page").should("have.length", 1);
    cy.get("main > [lang='en']").should("not.exist");
    cy.get(".domain-card p[lang='pt-BR']").first().should("contain.text", "Termos fundamentais de IA");
    cy.get(".certification-chooser").should("contain.text", "Escolha uma certificação");
    cy.get(".certification-card").should("have.length", 3);
    cy.get(".home-disclosures").should("contain.text", "a este navegador").and("contain.text", "Apagar histórico de estudo");
    cy.get(".locale-preview-notice").should("contain.text", "tradução automática opcional").and("contain.text", "não passaram por revisão humana");
    cy.contains("button", "Aprender").click({ force: true });
    cy.get(".app-shell").should("have.length", 1);
    cy.get(".sidebar").should("have.length", 1);
    cy.get(".main-toolbar").should("have.length", 1);
    cy.get("main > [lang='en']").should("not.exist");
    cy.get(".lesson h2[lang='pt-BR']").should("contain.text", "Construa o vocabulário");
    cy.get(".topic-list").should("contain.text", "classificação (classification)")
      .and("contain.text", "acurácia (accuracy)");
    cy.get(".theory-card[lang='pt-BR']").should("have.length", 4);
    cy.get(".locale-preview-notice").should("be.visible");
    checkAccessibility();
    cy.screenshot("pt-br-aif-foundations");
    cy.viewport(390, 844);
    cy.document().its("documentElement.scrollWidth").should("be.lte", 390);
    cy.get(".lesson h2[lang='pt-BR']").should("be.visible");
    checkAccessibility();
    cy.get(".domain-tabs [role='tab']").eq(1).click({ force: true });
    cy.get(".lesson h2[lang='pt-BR']").should("contain.text", "Entenda como a IA generativa funciona");
    cy.get(".theory-card h3").first().should("contain.text", "Modelos de base, transformers e geração");
    cy.get(".topic-list").should("contain.text", "janela de contexto (context window)");
    cy.get(".domain-tabs [role='tab']").eq(2).click({ force: true });
    cy.get(".lesson h2[lang='pt-BR']").should("contain.text", "Projete aplicações eficazes");
    cy.get(".theory-card h3").should("contain.text", "RAG, embeddings e bancos de vetores");
    cy.get(".domain-tabs [role='tab']").eq(3).click({ force: true });
    cy.get(".lesson h2[lang='pt-BR']").should("contain.text", "Promova resultados responsáveis com IA");
    cy.get(".topic-list").should("contain.text", "Equidade (fairness)");
    cy.get(".domain-tabs [role='tab']").eq(4).click({ force: true });
    cy.get(".lesson h2[lang='pt-BR']").should("contain.text", "Proteja e governe soluções de IA");
    cy.get(".comparison-list").should("contain.text", "Amazon Macie").and("contain.text", "AWS Artifact");
    cy.viewport(1440, 900);
    cy.reload();
    cy.get("html").should("have.attr", "lang", "pt-BR");
    cy.get(languageSwitch).should("have.attr", "data-locale", "pt-BR");
    cy.get(languageSwitch).click();
    cy.contains("button", "Home").click({ force: true });
    cy.contains("h1", "Ready when you are.").should("be.visible");
  });

  it("shows a reviewed AIF-C01 question in Portuguese inside an active canary session", () => {
    const attempt = {
      id: "canary-session-check",
      certificationId: "aif-c01",
      mode: "practice",
      status: "active",
      questionCount: 1,
      durationSeconds: null,
      startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null,
      submittedAt: null,
      questions: [{
        id: "official:aif-c01:v1.1:agentic-ai-definition",
        certificationId: "aif-c01",
        packId: "official-aif-c01-v1-1",
        domainId: 1,
        type: "multiple_choice",
        difficulty: "application",
        stem: "A system plans steps, calls tools, remembers relevant state, and checks progress toward a user goal. Which term best fits?",
        options: [
          { id: "a", text: "Agentic AI" }, { id: "b", text: "Batch inference" },
          { id: "c", text: "Model distillation" }, { id: "d", text: "Tokenization" },
        ],
        sources: [],
        verifiedAt: "2026-09-29T12:00:00.000Z",
        position: 0,
        response: null,
        confidence: null,
        flagged: false,
        checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startCanaryAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startCanaryAttempt").its("request.body").should("include", { mode: "practice", certificationId: "aif-c01" });
    cy.get(".question-panel h1").should("contain.text", "Um sistema planeja etapas");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    cy.get(".answer").should("contain.text", "IA agêntica (Agentic AI)");
    cy.get(".session-locale-notice").should("contain.text", "tradução automática opcional").and("contain.text", "não passaram por revisão humana");
    checkAccessibility();
  });

  it("localizes built-in AIF-C01 Domain 1 questions without altering option IDs", () => {
    const attempt = {
      id: "canary-seed-check", certificationId: "aif-c01", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "aif-d1-001-a", certificationId: "aif-c01", packId: "built-in-aif-c01", domainId: 1,
        type: "multiple_choice", difficulty: "recall",
        stem: "Which description best matches Machine learning?",
        options: [
          { id: "a", text: "systems learn patterns from data to make predictions or decisions" },
          { id: "b", text: "machine learning that uses multilayer neural networks" },
          { id: "c", text: "models create new content such as text, images, audio, or code" },
          { id: "d", text: "systems plan steps, use tools or memory, and act toward a goal" },
        ], sources: [], verifiedAt: "2026-09-29T12:00:00.000Z", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startSeedAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startSeedAttempt");
    cy.get(".question-panel h1").should("contain.text", "Qual descrição melhor define Aprendizado de máquina");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    cy.get(".answer").eq(0).should("contain.text", "sistemas aprendem padrões");
    cy.get(".answer").eq(1).should("contain.text", "redes neurais com várias camadas");
    cy.get(".session-locale-notice").should("contain.text", "tradução automática opcional").and("contain.text", "não passaram por revisão humana");
    checkAccessibility();
  });

  it("keeps bilingual terminology visible in built-in Domain 2 matching questions", () => {
    const attempt = {
      id: "canary-domain-two-check", certificationId: "aif-c01", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "aif-d2-002-b", certificationId: "aif-c01", packId: "built-in-aif-c01", domainId: 2,
        type: "matching", difficulty: "application", stem: "Match each GenAI term to its role.", options: [],
        matchPrompts: [
          { id: "p1", text: "Token" }, { id: "p2", text: "Embedding" },
          { id: "p3", text: "Chunk" }, { id: "p4", text: "Context window" },
        ],
        matchChoices: [
          { id: "m2", text: "Vector representation of meaning" }, { id: "m3", text: "Retrievable section of source material" },
          { id: "m4", text: "Limit on information considered in a request" }, { id: "m1", text: "Unit processed by a model" },
        ],
        sources: [], verifiedAt: "2026-09-29T12:00:00.000Z", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startDomainTwoAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startDomainTwoAttempt");
    cy.get(".question-panel h1").should("contain.text", "Associe cada termo de IA generativa");
    cy.get(".matching-list label").eq(0).should("contain.text", "Token");
    cy.get(".matching-list label").eq(1).should("contain.text", "Representação vetorial (Embedding)");
    cy.get(".matching-list select").first().should("contain.text", "Unidade processada pelo modelo");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    checkAccessibility();
  });

  it("shows RAG and fine-tuning as distinct Domain 3 options in Portuguese", () => {
    const attempt = {
      id: "canary-domain-three-check", certificationId: "aif-c01", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "aif-d3-002-b", certificationId: "aif-c01", packId: "built-in-aif-c01", domainId: 3,
        type: "matching", difficulty: "application", stem: "Match each adaptation method to its effect.", options: [],
        matchPrompts: [
          { id: "p1", text: "Prompt engineering" }, { id: "p2", text: "RAG" },
          { id: "p3", text: "Fine-tuning" }, { id: "p4", text: "Continued pre-training" },
        ],
        matchChoices: [
          { id: "m2", text: "Adds retrieved knowledge at inference" }, { id: "m3", text: "Updates weights with examples" },
          { id: "m4", text: "Extends domain knowledge with substantial data" }, { id: "m1", text: "Guides behavior through instructions" },
        ],
        sources: [], verifiedAt: "2026-09-29T12:00:00.000Z", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startDomainThreeAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startDomainThreeAttempt");
    cy.get(".question-panel h1").should("contain.text", "Associe cada método de adaptação");
    cy.get(".matching-list label").eq(1).should("contain.text", "Geração aumentada via recuperação (RAG)");
    cy.get(".matching-list label").eq(2).should("contain.text", "Ajuste fino (Fine-tuning)");
    cy.get(".matching-list select").should("contain.text", "Atualiza os pesos com exemplos");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    checkAccessibility();
  });

  it("localizes a reviewed imported AIF-C01 question while retaining its exam metric", () => {
    const attempt = {
      id: "canary-imported-question-check", certificationId: "aif-c01", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "cloudcertprep:aif-c01:aif-q004", certificationId: "aif-c01", packId: "cloudcertprep-aif-c01", domainId: 1,
        type: "multiple_choice", difficulty: "application",
        stem: "A manufacturer built a model that classifies photos of parts as defective or not. The team wants to know what proportion of the part images the model classified correctly. Which evaluation metric should they use?",
        options: [
          { id: "A", text: "Mean absolute error (MAE)" }, { id: "B", text: "Number of training epochs" },
          { id: "C", text: "Root mean squared error (RMSE)" }, { id: "D", text: "Accuracy" },
        ],
        sources: ["CloudCertPrep MIT source"], verifiedAt: "2026-06-02", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startImportedAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startImportedAttempt");
    cy.get(".question-panel h1").should("contain.text", "Um fabricante criou um modelo");
    cy.get(".answer").should("contain.text", "Acurácia (accuracy)");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    checkAccessibility();
  });

  it("localizes a reviewed imported CLF-C02 responsibility question in the canary", () => {
    const attempt = {
      id: "canary-imported-clf-check", certificationId: "clf-c02", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "cloudcertprep:clf-c02:q005", certificationId: "clf-c02", packId: "cloudcertprep-clf-c02", domainId: 2,
        type: "multiple_choice", difficulty: "application",
        stem: "Which statement is true regarding the AWS Shared Responsibility Model?",
        options: [
          { id: "A", text: "Responsibilities vary depending on the services used" },
          { id: "B", text: "Security of the IaaS services is the responsibility of AWS" },
          { id: "C", text: "Patching the guest OS is always the responsibility of AWS" },
          { id: "D", text: "Security of the managed services is the responsibility of the customer" },
        ],
        sources: ["CloudCertPrep MIT source"], verifiedAt: "2026-06-15", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startImportedClfAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get('select[aria-label="Certificação"]').select("clf-c02");
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startImportedClfAttempt");
    cy.get(".question-panel h1").should("contain.text", "modelo de responsabilidade compartilhada");
    cy.get(".answer").first().should("contain.text", "As responsabilidades variam conforme os serviços utilizados");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    checkAccessibility();
  });

  it("keeps Availability Zone resilience distinct from multi-Region disaster recovery", () => {
    const attempt = {
      id: "canary-clf-multi-region-check", certificationId: "clf-c02", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "cloudcertprep:clf-c02:q143", certificationId: "clf-c02", packId: "cloudcertprep-clf-c02", domainId: 1,
        type: "multiple_choice", difficulty: "application",
        stem: "How can a user protect against AWS service disruptions if a natural disaster affects an entire geographic area?",
        options: [
          { id: "A", text: "Deploy applications across multiple Availability Zones within an AWS Region" },
          { id: "B", text: "Use a hybrid cloud computing deployment model within the geographic area" },
          { id: "C", text: "Deploy applications across multiple AWS Regions" },
          { id: "D", text: "Store application artifacts using AWS Artifact and replicate them across multiple AWS Regions" },
        ],
        sources: ["CloudCertPrep MIT source"], verifiedAt: "2026-06-15", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startMultiRegionAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get('select[aria-label="Certificação"]').select("clf-c02");
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startMultiRegionAttempt");
    cy.get(".question-panel h1").should("contain.text", "desastre natural afeta uma região geográfica inteira");
    cy.get(".answer").should("contain.text", "várias Regiões da AWS");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    checkAccessibility();
  });

  it("distinguishes prompt-template extraction from prompt injection in Portuguese", () => {
    const attempt = {
      id: "canary-prompt-extraction-check", certificationId: "aif-c01", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "cloudcertprep:aif-c01:aif-q086", certificationId: "aif-c01", packId: "cloudcertprep-aif-c01", domainId: 3,
        type: "multiple_choice", difficulty: "application",
        stem: "Which prompt-based attack is specifically aimed at revealing a model's hidden system instructions?",
        options: [
          { id: "A", text: "Jailbreaking" }, { id: "B", text: "Prompt injection" },
          { id: "C", text: "Extracting the prompt template" }, { id: "D", text: "Prompted persona switching" },
        ],
        sources: ["CloudCertPrep MIT source"], verifiedAt: "2026-06-02", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startPromptExtractionAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startPromptExtractionAttempt");
    cy.get(".question-panel h1").should("contain.text", "ataque baseado em prompt");
    cy.get(".answer").eq(1).should("contain.text", "Injeção de prompt (prompt injection)");
    cy.get(".answer").eq(2).should("contain.text", "Extração do template de prompt");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    checkAccessibility();
  });

  it("localizes AWS CLI credentials without confusing them with console login", () => {
    const attempt = {
      id: "canary-cli-credentials-check", certificationId: "clf-c02", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "cloudcertprep:clf-c02:q036", certificationId: "clf-c02", packId: "cloudcertprep-clf-c02", domainId: 2,
        type: "multiple_choice", difficulty: "application",
        stem: "Which of the following must an IAM user provide to interact with AWS services using the AWS Command Line Interface (AWS CLI)?",
        options: [
          { id: "A", text: "Access keys" }, { id: "B", text: "Secret token" },
          { id: "C", text: "UserID" }, { id: "D", text: "User name and password" },
        ],
        sources: ["CloudCertPrep MIT source"], verifiedAt: "2026-06-15", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startCliCredentialsAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get('select[aria-label="Certificação"]').select("clf-c02");
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startCliCredentialsAttempt");
    cy.get(".question-panel h1").should("contain.text", "interface de linha de comando da AWS");
    cy.get(".answer").first().should("contain.text", "Chaves de acesso (access keys)");
    cy.get(".answer").eq(3).should("contain.text", "Nome de usuário e senha");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    checkAccessibility();
  });

  it("explains the greatest security responsibility and the interruption tradeoff", () => {
    const aifAttempt = {
      id: "canary-security-scope-check", certificationId: "aif-c01", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "cloudcertprep:aif-c01:aif-q030", certificationId: "aif-c01", packId: "cloudcertprep-aif-c01", domainId: 5,
        type: "multiple_choice", difficulty: "application",
        stem: "An insurer is mapping its generative AI projects onto the Generative AI Security Scoping Matrix. Which scope leaves the insurer with the MOST security responsibility?",
        options: [
          { id: "A", text: "Building and training a generative AI model from scratch using data the company owns" },
          { id: "B", text: "Fine-tuning an existing third-party foundation model (FM) with the company's own data" },
          { id: "C", text: "Building an application on top of an existing third-party foundation model (FM)" },
          { id: "D", text: "Using a third-party enterprise application that has generative AI features built in" },
        ],
        sources: ["CloudCertPrep MIT source"], verifiedAt: "2026-06-02", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: aifAttempt }).as("startSecurityScopeAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startSecurityScopeAttempt");
    cy.get(".question-panel h1").should("contain.text", "matriz de escopo de segurança");
    cy.get(".answer").first().should("contain.text", "Criar e treinar do zero");
    cy.get(".answer").eq(1).should("contain.text", "Ajustar finamente (fine-tune)");

    const clfAttempt = {
      id: "canary-spot-pricing-check", certificationId: "clf-c02", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "cloudcertprep:clf-c02:q029", certificationId: "clf-c02", packId: "cloudcertprep-clf-c02", domainId: 4,
        type: "multiple_choice", difficulty: "application",
        stem: "You are working on a project that involves creating thumbnails of millions of images. Consistent uptime is not an issue, and continuous processing is not required. Which EC2 buying option would be the most cost-effective?",
        options: [
          { id: "A", text: "Reserved Instances" }, { id: "B", text: "On-demand Instances" },
          { id: "C", text: "Dedicated Instances" }, { id: "D", text: "Spot Instances" },
        ],
        sources: ["CloudCertPrep MIT source"], verifiedAt: "2026-06-15", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: clfAttempt }).as("startSpotAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get('select[aria-label="Certificação"]').select("clf-c02");
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startSpotAttempt");
    cy.get(".question-panel h1").should("contain.text", "criar miniaturas de milhões de imagens");
    cy.get(".answer").eq(3).should("contain.text", "Instâncias Spot (Spot Instances)");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    checkAccessibility();
  });

  it("distinguishes Bedrock invocation logging from CloudTrail API auditing", () => {
    const attempt = {
      id: "canary-bedrock-logging-check", certificationId: "aif-c01", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "cloudcertprep:aif-c01:aif-q061", certificationId: "aif-c01", packId: "cloudcertprep-aif-c01", domainId: 5,
        type: "multiple_choice", difficulty: "application",
        stem: "An AI practitioner relies on an Amazon Bedrock base model to summarize support chats and wants to keep a record of what goes into and comes out of the model for monitoring. Which approach should the practitioner take?",
        options: [
          { id: "A", text: "Set AWS CloudTrail as the model's log destination" },
          { id: "B", text: "Configure model invocation logging in Amazon EventBridge" },
          { id: "C", text: "Turn on model invocation logging in Amazon Bedrock" },
          { id: "D", text: "Set AWS Audit Manager as the model's log destination" },
        ],
        sources: ["CloudCertPrep MIT source"], verifiedAt: "2026-06-02", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startBedrockLoggingAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startBedrockLoggingAttempt");
    cy.get(".question-panel h1").should("contain.text", "dados enviados ao modelo");
    cy.get(".answer").first().should("contain.text", "AWS CloudTrail");
    cy.get(".answer").eq(2).should("contain.text", "registro de invocações de modelos no Amazon Bedrock");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    checkAccessibility();
  });

  it("shows why approved-source RAG is different from broadly fine-tuning a medical model", () => {
    const attempt = {
      id: "canary-approved-rag-check", certificationId: "aif-c01", mode: "practice", status: "active",
      questionCount: 1, durationSeconds: null, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: null, submittedAt: null, questions: [{
        id: "cloudcertprep:aif-c01:aif-q394", certificationId: "aif-c01", packId: "cloudcertprep-aif-c01", domainId: 5,
        type: "multiple_choice", difficulty: "application",
        stem: "A compliance team at a pharmaceutical company uses a generative AI assistant to answer questions about drug interactions. To reduce the risk of the model generating incorrect medical information, the team wants every answer verified against approved reference documents. Which technique meets this requirement?",
        options: [
          { id: "A", text: "Increase the model's temperature parameter" },
          { id: "B", text: "Apply RAG grounding with approved reference documents" },
          { id: "C", text: "Fine-tune the model on more general medical data" },
          { id: "D", text: "Use a larger foundation model" },
        ],
        sources: ["CloudCertPrep MIT source"], verifiedAt: "2026-06-03", position: 0,
        response: null, confidence: null, flagged: false, checked: false,
      }],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startApprovedRagAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button", "Praticar").click({ force: true });
    cy.get(".button.primary.large").click({ force: true });
    cy.wait("@startApprovedRagAttempt");
    cy.get(".question-panel h1").should("contain.text", "documentos de referência aprovados");
    cy.get(".answer").eq(1).should("contain.text", "fundamentação por RAG");
    cy.get(".answer").eq(2).should("contain.text", "Ajustar finamente (fine-tune)");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    checkAccessibility();
  });

  it("shows all CLF-C02 learning outlines in Portuguese with the PT-BR canary", () => {
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get('select[aria-label="Certificação"]').select("clf-c02");
    cy.contains("button", "Aprender").click({ force: true });
    const titles = ["Conceitos de nuvem", "Segurança e conformidade", "Tecnologia e serviços de nuvem", "Faturamento, preços e suporte"];
    titles.forEach((title, index) => {
      cy.get(".domain-tabs [role='tab']").eq(index).click({ force: true });
      cy.get(".lesson h2[lang='pt-BR']").should("contain.text", title);
      cy.get(".theory-card[lang='pt-BR']").should("have.length", 3);
    });
    cy.get(".domain-tabs [role='tab']").eq(2).click({ force: true });
    cy.get(".topic-list").should("contain.text", "Regions").and("contain.text", "Availability Zones");
    checkAccessibility();
  });

  it("carries PT-BR through simulation setup and the results review", () => {
    const question = {
      id: "official:aif-c01:v1.1:agentic-ai-definition",
      certificationId: "aif-c01", packId: "official-aif-c01-v1-1", domainId: 1,
      type: "multiple_choice", difficulty: "application",
      stem: "A system plans steps, calls tools, remembers relevant state, and checks progress toward a user goal. Which term best fits?",
      options: [{ id: "a", text: "Agentic AI" }, { id: "b", text: "Batch inference" }],
      sources: ["AWS documentation"], verifiedAt: "2026-09-29T12:00:00.000Z",
      position: 0, response: ["a"], confidence: "high", flagged: false, checked: true,
      feedback: { correct: true, correctAnswer: ["a"], explanation: "Agentic AI plans and uses tools.", distractorExplanations: {} },
      scored: true,
    };
    const attempt = {
      id: "canary-results-check", certificationId: "aif-c01", mode: "simulation", status: "active",
      questionCount: 1, durationSeconds: 5400, startedAt: "2026-09-29T12:00:00.000Z",
      deadlineAt: "2026-09-29T13:30:00.000Z", submittedAt: null, questions: [{ ...question, feedback: undefined, scored: undefined }],
    };
    const result = {
      attemptId: attempt.id, certificationId: "aif-c01", mode: "simulation", score: 1, scoredTotal: 1,
      percentage: 100, unanswered: 0, elapsedSeconds: 120, readiness: "strong",
      domainScores: [{ domainId: 1, correct: 1, total: 1, percentage: 100 }],
      recommendations: ["Maintain mixed retrieval practice across all domains"], questions: [question],
    };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startResultsAttempt");
    cy.intercept("POST", `/api/attempts/${attempt.id}/submit`, { statusCode: 200, body: result }).as("submitResultsAttempt");
    cy.visit("/?canary=pt-BR", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button", "Simulado").click({ force: true });
    cy.contains("h1", "Pratique no ritmo da prova.").should("be.visible");
    cy.contains("Pontuadas + não pontuadas ocultas").should("be.visible");
    cy.contains("button", "Iniciar simulado de 90 minutos").click({ force: true });
    cy.wait("@startResultsAttempt");
    cy.contains("button", "Entregar").click({ force: true });
    cy.contains("button", "Entregar agora").click({ force: true });
    cy.wait("@submitResultsAttempt");
    cy.contains("h1", "Boa base para sua primeira tentativa.").should("be.visible");
    cy.contains("button", "Baixar relatório de estudo").should("be.visible");
    cy.contains("Desempenho por domínio").should("be.visible");
    cy.contains("Fundamentos de IA e aprendizado de máquina").should("be.visible");
    cy.get(".review-summary small[lang='pt-BR']").should("contain.text", "Um sistema planeja etapas");
    checkAccessibility();
  });

  it("completes all four question formats in Portuguese and downloads a Portuguese report", () => {
    const base = { certificationId: "aif-c01", packId: "cloudcertprep-aif-c01", difficulty: "application", sources: ["CloudCertPrep MIT source"], verifiedAt: "2026-06-13", response: null, confidence: null, flagged: false, checked: false };
    const questions = [
      { ...base, id: "cloudcertprep:aif-c01:aif-q008", domainId: 3, objective: "3.3", type: "multiple_choice", position: 0, stem: "A manufacturer needs a high-accuracy labeled image dataset for a defect-detection model.", options: ["Automated annotation", "Human-in-the-loop validation", "Synthetic image generation", "Automated active-learning labeling"].map((text, index) => ({ id: "ABCD"[index], text })) },
      { ...base, id: "cloudcertprep:aif-c01:aif-q040", domainId: 5, objective: "5.1", type: "multiple_response", position: 1, stem: "Which two capabilities help demonstrate compliance?", options: ["Cost optimization", "Data protection", "Elastic auto scaling", "Threat detection", "Faster time to market"].map((text, index) => ({ id: "ABCDE"[index], text })) },
      { ...base, id: "cloudcertprep:aif-c01:aif-q457", domainId: 1, objective: "1.3", type: "ordering", position: 2, stem: "Arrange the ML lifecycle stages.", options: ["Train the model", "Engineer features", "Deploy the model", "Define the problem", "Collect records"].map((text, index) => ({ id: "ABCDE"[index], text })) },
      { ...base, id: "cloudcertprep:aif-c01:aif-q458", domainId: 1, objective: "1.1", type: "matching", position: 3, stem: "Match each machine learning approach.", options: ["Classification", "Clustering", "Reinforcement learning", "Regression"].map((text, index) => ({ id: "ABCD"[index], text })), matchPrompts: ["Classification", "Clustering", "Reinforcement learning", "Regression"].map((text, index) => ({ id: "ABCD"[index], text })), matchChoices: ["Customer segments", "House price", "Robot rewards", "Spam labels"].map((text, index) => ({ id: String(index + 1), text })) },
    ];
    const attempt = { id: "ptbr-formats", certificationId: "aif-c01", mode: "simulation", status: "active", questionCount: 4, durationSeconds: null, startedAt: "2026-09-30T12:00:00.000Z", deadlineAt: null, submittedAt: null, questions };
    cy.intercept("POST", "/api/attempts", { statusCode: 201, body: attempt }).as("startFormats");
    cy.intercept("PUT", `/api/attempts/${attempt.id}/response`, (request) => {
      const question = questions.find((item) => item.id === request.body.questionId)!;
      question.response = request.body.response;
      question.confidence = request.body.confidence;
      question.flagged = request.body.flagged;
      request.reply({ statusCode: 200, body: attempt });
    }).as("saveFormat");
    const answers: Record<string, string[] | Record<string, string>> = {
      "cloudcertprep:aif-c01:aif-q008": ["B"], "cloudcertprep:aif-c01:aif-q040": ["B", "D"],
      "cloudcertprep:aif-c01:aif-q457": ["D", "E", "B", "A", "C"], "cloudcertprep:aif-c01:aif-q458": { A: "4", B: "1", C: "3", D: "2" },
    };
    const resultQuestions = questions.map((question) => ({ ...question, response: answers[question.id], scored: true, checked: true, feedback: { correct: true, correctAnswer: answers[question.id], explanation: `Explanation for ${question.id}`, distractorExplanations: {} } }));
    const result = { attemptId: attempt.id, certificationId: "aif-c01", mode: "simulation", score: 4, scoredTotal: 4, percentage: 100, unanswered: 0, elapsedSeconds: 60, readiness: "strong", domainScores: [{ domainId: 1, correct: 2, total: 2, percentage: 100 }, { domainId: 3, correct: 1, total: 1, percentage: 100 }, { domainId: 5, correct: 1, total: 1, percentage: 100 }], recommendations: ["Maintain mixed retrieval practice across all domains"], questions: resultQuestions };
    cy.intercept("POST", `/api/attempts/${attempt.id}/submit`, { statusCode: 200, body: result }).as("submitFormats");

    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); window.localStorage.setItem("cloud-certification-lab:locale", "pt-BR"); } });
    cy.contains("button", "Simulado").click({ force: true });
    cy.contains("button", "Iniciar simulado").click({ force: true });
    cy.wait("@startFormats");
    cy.get(".question-panel").should("have.attr", "lang", "pt-BR");
    cy.get(".answer").eq(1).click(); cy.wait("@saveFormat");
    cy.get(".question-nav button").eq(1).click();
    cy.contains("Múltiplas respostas").should("be.visible");
    cy.get(".answer").eq(1).click(); cy.wait("@saveFormat");
    cy.get(".answer").eq(3).click(); cy.wait("@saveFormat");
    cy.get(".question-nav button").eq(2).click();
    cy.contains("Ordenação").should("be.visible");
    cy.contains("button", "Confirmar esta ordem").click(); cy.wait("@saveFormat");
    cy.get(".question-nav button").eq(3).click();
    cy.contains("Associação").should("be.visible");
    [[0, "4"], [1, "1"], [2, "3"], [3, "2"]].forEach(([index, value]) => { cy.get(".matching-list select").eq(Number(index)).select(String(value)); cy.wait("@saveFormat"); });
    cy.contains("button", "Entregar").click({ force: true });
    cy.contains("button", "Entregar agora").click({ force: true });
    cy.wait("@submitFormats");
    cy.contains("h1", "Boa base para sua primeira tentativa.").should("be.visible");
    cy.contains("button", "Baixar relatório de estudo").click();
    cy.readFile(`${Cypress.config("downloadsFolder")}/aif-c01-study-report-ptbr-for-pt-BR.md`).should("contain", "# Relatório de estudo").and("contain", "## Desempenho por tema").and("not.contain", "answer key");
    checkAccessibility();
  });

  for (const atmosphere of atmospheres) {
    for (const view of views) {
      it(`${view} is accessible in ${atmosphere}`, () => {
        visit(atmosphere);
        if (view !== "Home") cy.contains("button", view).click({ force: true });
        cy.get("main").should("be.visible");
        checkAccessibility();
        cy.screenshot(`${view.toLowerCase()}-${atmosphere}`);
        if (atmosphere === "night") checkNightReadingSurfaces();
      });
    }
  }

  it("Focus mode removes the sky and ambient decoration on every overview", () => {
    for (const view of views) {
      visit("night", true);
      if (view !== "Home") cy.contains("button", view).click({ force: true });
      cy.get(".app-shell").should("have.class", "focus-mode");
      cy.get(".sky-canvas").should("not.be.visible");
      cy.get(".main-content").should("have.css", "background-color", "rgb(255, 255, 255)");
      checkAccessibility();
      checkFocusReadingText();
      cy.screenshot(`${view.toLowerCase()}-focus`);
    }
  });

  it("the toolbar controls explain the selected certification and next atmosphere", () => {
    visit("night");
    cy.get('select[aria-label="Certification"]').should("have.value", "aif-c01");
    cy.get('select[aria-label="Certification"] option').then(($options) => {
      expect(Array.from($options, (option) => option.textContent)).to.have.members(["AIF-C01", "CLF-C02", "AIB-C01"]);
    });
    cy.get('select[aria-label="Certification"]').select("clf-c02").should("have.value", "clf-c02");
    cy.get(".study-overview-heading").should("contain.text", "CLF-C02");
    cy.get('button[aria-label^="Atmosphere:"]').should("have.attr", "title").and("match", /switch to Day/i);
  });

  it("keeps the complete overview navigation available and accessible in Portuguese", () => {
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); window.localStorage.setItem("cloud-certification-lab:locale", "pt-BR"); } });
    const portugueseViews = ["Início", "Aprender", "Praticar", "Simulado", "Resultados"];
    portugueseViews.forEach((view) => {
      cy.contains("button", view).click({ force: true });
      cy.get("main").should("be.visible");
      cy.get("html").should("have.attr", "lang", "pt-BR");
      cy.get(languageSwitch).should("have.attr", "data-locale", "pt-BR");
      checkAccessibility();
    });
  });

  it("an expanded rail moves main content instead of covering it", () => {
    visit("night");
    cy.get(".nav-item").first().focus();
    cy.get(".sidebar").should(($sidebar) => expect($sidebar[0].getBoundingClientRect().width).to.be.gte(230));
    cy.get(".sidebar").then(($sidebar) => {
      cy.get(".main-content").then(($content) => {
        expect($sidebar[0].getBoundingClientRect().right).to.be.at.most($content[0].getBoundingClientRect().left);
      });
    });
  });
});
