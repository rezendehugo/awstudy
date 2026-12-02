describe("question notes", () => {
  it("finishes a timed session after an in-flight note save at the deadline", () => {
    cy.clock(Date.now());
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get(".jump-back-grid").contains("button", "Practice").click();
    cy.contains("label", "Timed practice").find("input").check({ force: true });
    cy.contains("label", "Time limit").find("select").select("10");
    cy.contains("button", "Start practice").click();
    cy.get("#question-note").type("Keep this timed note");
    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    cy.intercept("PUT", "**/api/attempts/*/note", (request) => pending.then(() => request.continue())).as("timedNote");
    cy.contains("button", "Save note").click();
    cy.contains("button", "Saving…").should("be.disabled");
    cy.tick(11 * 60 * 1000);
    cy.then(() => release());
    cy.wait("@timedNote").its("response.statusCode").should("eq", 200);
    cy.get(".result-hero", { timeout: 15000 }).should("be.visible");
  });
  it("saves notes independently, restores them on resume and includes them in the report", () => {
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.intercept("POST", "/api/attempts").as("startAttempt");
    cy.get(".jump-back-grid").contains("button", "Practice").click();
    cy.contains("button", "Start practice").click();
    cy.wait("@startAttempt").then(({ response }) => {
      const attemptId = response!.body.id as string;
      cy.get("#question-note").type("Review IAM policies and resource permissions");
      cy.intercept("PUT", `**/api/attempts/${attemptId}/note`).as("saveNote");
      cy.contains("button", "Save note").click();
      cy.wait("@saveNote").its("response.statusCode").should("eq", 200);
      cy.contains("Saved notes appear in your report.").should("be.visible");
      cy.reload();
      cy.contains("button", "Resume").click();
      cy.get("#question-note").should("have.value", "Review IAM policies and resource permissions");
      cy.get("#question-note").type(" before deployment");
      cy.get(".session-status").contains("button", "Submit").click();
      cy.contains("Unsaved notes will be saved before submission.").should("be.visible");
      let releaseSubmit!: () => void;
      const pendingSubmit = new Promise<void>((resolve) => { releaseSubmit = resolve; });
      cy.intercept("POST", `**/api/attempts/${attemptId}/submit`, (request) => pendingSubmit.then(() => request.continue())).as("submitAttempt");
      cy.contains("button", "Submit now").click();
      cy.get("#question-note").should("be.disabled");
      cy.then(() => releaseSubmit());
      cy.wait("@submitAttempt");
      cy.contains("button", "Download study report").click();
      cy.readFile(`${Cypress.config("downloadsFolder")}/aif-c01-study-report-${attemptId.slice(0, 8)}.md`).should("contain", "Your question notes").and("contain", "Review IAM policies and resource permissions before deployment");
    });
  });
});
