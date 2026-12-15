describe("study session layout", () => {
  for (const width of [390, 650, 1440]) {
    it(`keeps session controls accessible without per-question credit at ${width}px`, () => {
      cy.viewport(width, 900);
      cy.intercept("POST", "/api/attempts", (request) => request.continue((response) => {
        response.body.questions[0].provenance = {
          repository: "https://github.com/zghanw/aws-ai-business-strategist",
          sourcePath: "data/d2.js",
          upstreamId: "d2-10",
        };
      })).as("start");
      cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
      cy.get(".jump-back-grid").contains("button", "Practice").click();
      cy.contains("button", "Start practice").click();
      cy.wait("@start");
      cy.get(".question-footer .note-toggle").should("be.visible");
      cy.get(".question-meta").should("be.visible");
      cy.get(".session-source, .question-source-attribution").should("not.exist");
      cy.get(".question-nav").should("have.css", "display", "flex");
      cy.document().its("documentElement.scrollWidth").should("be.lte", width);
      cy.injectAxe();
      cy.checkA11y(undefined, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } });
    });
  }
  it("marks Portuguese controls in an English fallback question", () => {
    cy.intercept("POST", "/api/attempts", (request) => request.continue((response) => {
      response.body.questions[0].id = "untranslated-question";
    }));
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get(".jump-back-grid").contains("button", "Practice").click();
    cy.contains("button", "Start practice").click();
    cy.get(".session-status .language-switch").click();
    cy.get(".question-panel").should("have.attr", "lang", "en");
    cy.get(".note-toggle").should("have.attr", "lang", "pt-BR");
  });
  it("keeps timed simulation and submission available in the refreshed layout", () => {
    cy.viewport(650, 900);
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get(".jump-back-grid").contains("button", /simulation/i).click();
    cy.contains("button", /Begin .*minute simulation/).click();
    cy.get(".session-status .timer").should("be.visible");
    cy.get(".session-status .language-switch").click();
    cy.contains("As respostas são salvas automaticamente.").should("not.exist");
    cy.get(".session-status .language-switch").click();
    cy.get(".question-meta").should("not.exist");
    cy.contains("Answers save automatically.").should("not.exist");
    cy.get(".question-nav").should("have.css", "display", "flex");
    cy.get(".question-footer .note-toggle").should("be.visible").click();
    cy.get("#question-note").should("be.visible");
    cy.get(".session-status").contains("button", "Submit").click();
    cy.get('[role="dialog"]').should("be.visible");
    cy.contains("button", "Keep working").click();
    cy.get("#question-note").should("be.visible");
  });
});
