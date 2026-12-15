describe("question notes", () => {
  it("opens and closes notes with the icon or N shortcut without losing a draft", () => {
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get(".jump-back-grid").contains("button", "Practice").click();
    cy.contains("button", "Start practice").click();
    cy.get("#question-note").should("not.exist");
    cy.get(".note-toggle").should("have.attr", "aria-expanded", "false").click();
    cy.get("#question-note").type("Remember this draft");
    cy.get(".note-toggle").click();
    cy.get("#question-note").should("not.exist");
    cy.get(".note-draft-status").should("contain.text", "Unsaved notes");
    cy.window().then((win) => {
      const event = new win.Event("beforeunload", { cancelable: true });
      win.dispatchEvent(event);
      expect(event.defaultPrevented).to.equal(true);
    });
    cy.get("body").click(0, 0);
    cy.press("n");
    cy.get("#question-note").should("have.value", "Remember this draft").and("be.focused");
    cy.get("#question-note").type(" n").should("have.value", "Remember this draft n");
  });
  it("retains separate unsaved drafts across questions and exports both", () => {
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.intercept("POST", "/api/attempts").as("startDrafts");
    cy.get(".jump-back-grid").contains("button", "Practice").click();
    cy.contains("button", "Start practice").click();
    cy.wait("@startDrafts").then(({ response }) => {
      const attemptId = response!.body.id as string;
      cy.get(".note-toggle").click();
      cy.get("#question-note").type("Draft for question one");
      cy.get(".question-nav button").eq(1).click();
      cy.get("#question-note").should("have.value", "").type("Draft for question two");
      cy.get(".question-nav button").first().click();
      cy.get("#question-note").should("have.value", "Draft for question one");
      cy.get(".note-toggle").click();
      cy.get(".note-draft-status").should("be.visible");
      cy.get(".session-status").contains("button", "Submit").click();
      cy.contains("Unsaved notes will be saved before submission.").should("be.visible");
      cy.contains("button", "Submit now").click();
      cy.contains("button", "Download study report").click();
      cy.readFile(`${Cypress.config("downloadsFolder")}/aif-c01-study-report-${attemptId.slice(0, 8)}.md`)
        .should("contain", "Draft for question one").and("contain", "Draft for question two");
    });
  });
  it("warns when a saved note is cleared and the editor is closed", () => {
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get(".jump-back-grid").contains("button", "Practice").click();
    cy.contains("button", "Start practice").click();
    cy.get(".note-toggle").click();
    cy.get("#question-note").type("Saved note");
    cy.contains("button", "Save note").click();
    cy.contains("Saved notes appear in your report.").should("be.visible");
    cy.get("#question-note").clear();
    cy.get(".note-toggle").click();
    cy.get(".note-draft-status").should("contain.text", "Unsaved notes");
    cy.window().then((win) => {
      const event = new win.Event("beforeunload", { cancelable: true });
      win.dispatchEvent(event);
      expect(event.defaultPrevented).to.equal(true);
    });
  });
  it("opens notes with N while an answer is focused", () => {
    cy.intercept("POST", "/api/attempts", (request) => request.continue((response) => {
      const questions = response.body.questions;
      const index = questions.findIndex((question: { type: string }) => question.type === "multiple_choice");
      expect(index).to.be.at.least(0);
      [questions[0], questions[index]] = [questions[index], questions[0]];
    }));
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get(".jump-back-grid").contains("button", "Practice").click();
    cy.contains("button", "Start practice").click();
    cy.get('.answer input[type="radio"]').first().focus();
    cy.press("n");
    cy.get("#question-note").should("be.focused");
  });
  for (const width of [390, 1440]) {
    it(`keeps question numbers in a horizontal scrollable row at ${width}px`, () => {
      cy.viewport(width, 900);
      cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
      cy.get(".jump-back-grid").contains("button", "Practice").click();
      cy.contains("label", "Number of questions").find("select").select("65");
      cy.contains("button", "Start practice").click();
      cy.get(".question-nav").should(($nav) => {
        expect(getComputedStyle($nav[0]).display).to.equal("flex");
        expect($nav[0].scrollWidth).to.be.greaterThan($nav[0].clientWidth);
      });
      if (width === 390) {
        cy.get("body").click(0, 0);
        for (let index = 0; index < 20; index++) cy.press(Cypress.Keyboard.Keys.RIGHT);
        cy.get('.question-nav button[aria-current="step"]').should("have.text", "21");
        cy.get(".question-nav").should(($nav) => {
          const nav = $nav[0].getBoundingClientRect();
          const current = $nav[0].querySelector('[aria-current="step"]')!.getBoundingClientRect();
          expect(current.left).to.be.at.least(nav.left);
          expect(current.right).to.be.at.most(nav.right);
        });
      }
      cy.get(".question-nav button").last().click();
      cy.get(".question-nav button").last().should("have.attr", "aria-current", "step");
    });
  }

  it("finishes a timed session after an in-flight note save at the deadline", () => {
    cy.clock(Date.now());
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get(".jump-back-grid").contains("button", "Practice").click();
    cy.contains("label", "Timed practice").find("input").check({ force: true });
    cy.contains("label", "Time limit").find("select").select("10");
    cy.contains("button", "Start practice").click();
    cy.get(".note-toggle").click();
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
      cy.get(".note-toggle").click();
      cy.get("#question-note").type("Review IAM policies and resource permissions");
      cy.intercept("PUT", `**/api/attempts/${attemptId}/note`).as("saveNote");
      cy.contains("button", "Save note").click();
      cy.wait("@saveNote").its("response.statusCode").should("eq", 200);
      cy.contains("Saved notes appear in your report.").should("be.visible");
      cy.reload();
      cy.contains("button", "Resume").click();
      cy.get(".note-toggle").click();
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
