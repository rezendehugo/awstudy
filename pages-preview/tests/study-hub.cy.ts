/// <reference types="cypress" />
/// <reference types="cypress-axe" />

function visitHub(width = 390) {
  cy.viewport(width, 900);
  cy.visit("/awstudy/", {
    onBeforeLoad(win) {
      win.localStorage.clear();
      Object.defineProperty(win.navigator, "language", { value: "en-US" });
    },
  });
}

describe("study hub", () => {
  for (const width of [390, 650, 1440]) {
    it(`shows the four usable certification guides at ${width}px`, () => {
      visitHub(width);
      cy.document().its("documentElement.scrollWidth").should("be.lte", width);
      cy.get(".track-card").should("have.length", 4);
      for (const code of ["CLF-C02", "AIF-C01", "AIB-C01", "SAA-C03"]) {
        cy.contains(".track-card", code).within(() => {
          cy.get("summary").should("be.visible").click();
          cy.get(".track-guide").should("be.visible").within(() => {
            cy.get("a[href^='https://']").should("exist");
          });
        });
        cy.document().its("documentElement.scrollWidth").should("be.lte", width);
      }
      cy.get(".practice-launch").should("be.visible");
      cy.get(".welcome-actions .primary").should("be.visible");
    });
  }

  for (const theme of ["light", "dark"]) {
    it(`meets accessibility checks in ${theme} theme`, () => {
      visitHub(650);
      cy.get(".preferences select").select(theme);
      cy.get(".track-card summary").first().click();
      cy.injectAxe();
      cy.checkA11y(undefined, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } }, (violations) => { if (violations.length) throw new Error(violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(", ")).join("; ")}`).join(" | ")); });
    });
  }

  it("navigates between the study hub and practice using the shared header", () => {
    visitHub(390);
    cy.get(".hub-primary-nav").contains("button", "Practice").click();
    cy.get(".practice-launch").should("be.visible").click();
    cy.get(".quick-practice").should("be.visible");
    cy.get(".hub-primary-nav").contains("button", "Learn").click();
    cy.get("#study-tracks").should("be.visible");
    cy.get(".track-card").should("have.length", 4);
  });

  it("supports keyboard access to guides and persistent language choice", () => {
    visitHub(650);
    cy.get(".track-card summary").first().then(($summary) => $summary[0].focus());
    cy.focused().should("match", "summary");
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.get(".track-card").first().find(".track-guide").should("be.visible");
    cy.get(".preview-language").click();
    cy.get("html").should("have.attr", "lang", "pt-BR");
    cy.reload();
    cy.get("html").should("have.attr", "lang", "pt-BR");
    cy.get(".track-card").should("have.length", 4);
  });

  it("preserves an active simulation while using quick practice", () => {
    visitHub(650);
    cy.get(".welcome-actions .primary").click();
    cy.window().then((win) => {
      const before = win.localStorage.getItem("awstudy-preview-attempt-v1");
      expect(JSON.parse(before!).status).to.equal("active");
      cy.get(".hub-navigation button").click();
      cy.contains("Your simulation timer is still running").should("be.visible");
      cy.get(".practice-launch").click();
      cy.contains("Your simulation timer is still running").should("be.visible");
      cy.contains("button", "Return to simulation").click();
      cy.get(".exam").should("be.visible");
      cy.window().then((current) => expect(current.localStorage.getItem("awstudy-preview-attempt-v1")).to.equal(before));
    });
  });

  it("resumes a separate untimed practice session and reviews results", () => {
    visitHub(650);
    const fullAttempt = JSON.stringify({ version: 1, status: "ready", startedAt: null, deadlineAt: null, submittedAt: null, position: 0, answers: {} });
    cy.window().then((win) => win.localStorage.setItem("awstudy-preview-attempt-v1", fullAttempt));
    cy.get(".practice-launch").click();
    cy.get(".quick-practice").should("contain.text", "Question 1 of 20");
    cy.injectAxe();
    cy.checkA11y(undefined, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } }, (violations) => { if (violations.length) throw new Error(violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(", ")).join("; ")}`).join(" | ")); });
    cy.get(".quick-practice input[type=radio], .quick-practice input[type=checkbox]").first().check({ force: true });
    cy.contains(".quick-practice button", "Next").click();
    cy.get(".quick-practice").should("contain.text", "Question 2 of 20");
    cy.reload();
    cy.get(".quick-practice").should("contain.text", "Question 2 of 20");
    cy.contains(".quick-practice button", "Previous").click();
    cy.get(".quick-practice input:checked").should("exist");
    for (let position = 1; position < 20; position++) cy.contains(".quick-practice button", "Next").click();
    cy.get(".quick-practice").should("contain.text", "Question 20 of 20");
    cy.contains(".quick-practice button", "Finish practice").click();
    cy.contains("Practice results").should("be.visible");
    cy.injectAxe();
    cy.checkA11y(undefined, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } }, (violations) => { if (violations.length) throw new Error(violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(", ")).join("; ")}`).join(" | ")); });
    cy.get(".quick-review-item button").first().click();
    cy.get(".quick-review-item").first().should("contain.text", "Correct answer");
    cy.window().then((win) => expect(win.localStorage.getItem("awstudy-preview-attempt-v1")).to.equal(fullAttempt));
  });
  it("identifies English SAA questions and explanations in Portuguese mode", () => {
    visitHub(650);
    cy.get(".preview-language").click();
    cy.get('select[aria-label="Certificação"]').select("saa");
    cy.get(".practice-launch").click();
    cy.get(".quick-practice").should("contain.text", "Questões disponíveis em inglês.");
    cy.get(".quick-card h1").should("have.attr", "lang", "en");
    cy.contains("button", "Finalizar prática").click();
    cy.get(".quick-review-item").first().find("small").should("have.attr", "lang", "en");
    cy.get(".quick-review-item button").first().click();
    cy.get(".quick-review-item").first().find("p[lang=en]").should("exist");
  });
  it("keeps a ready SAA hub on reload when an AIF exam is active", () => {
    visitHub(650);
    cy.get(".welcome-actions .primary").click();
    cy.get(".hub-navigation button").click();
    cy.get('select[aria-label="Certification"]').select("saa");
    cy.reload();
    cy.get(".study-hub").should("be.visible");
    cy.get('select[aria-label="Certification"]').should("have.value", "saa");
  });
  it("resumes SAA on reload even when no AIF exam exists", () => {
    visitHub(650);
    cy.get('select[aria-label="Certification"]').select("saa");
    cy.get(".welcome-actions .primary").click();
    cy.get(".exam").should("be.visible");
    cy.reload();
    cy.get(".exam").should("be.visible");
  });
  it("runs SAA practice and a separate timed simulation without replacing an AIF attempt", () => {
    visitHub(650);
    cy.get(".welcome-actions .primary").click();
    cy.window().then(win => {
      const saved = win.localStorage.getItem("awstudy-preview-attempt-v1");
      expect(saved).to.be.a("string");
      cy.get(".hub-navigation button").click();
      cy.get('select[aria-label="Certification"]').select("saa");
      cy.get(".practice-launch").click();
      cy.get(".quick-practice").should("contain.text", "SAA-C03").and("contain.text", "Question 1 of 20");
      cy.get(".quick-back").click();
      cy.get(".welcome-actions .primary").click();
      cy.get(".exam").should("be.visible");
      cy.get(".summary .big-time").invoke("text").should("match", /^129:|^130:/);
      cy.window().then(current => {
        expect(current.localStorage.getItem("awstudy-preview-attempt-v1")).to.equal(saved);
        const saa = JSON.parse(current.localStorage.getItem("awstudy-preview-saa-attempt-v1")!);
        expect(saa.selectedQuestions).to.have.length(65);
        expect(saa.selectedQuestions.filter((q: {scored: boolean}) => q.scored)).to.have.length(50);
      });
      cy.reload();
      cy.get(".exam").should("be.visible");
    });
  });

});
