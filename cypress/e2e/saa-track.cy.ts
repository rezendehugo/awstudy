describe("Solutions Architect Associate track", () => {
  it("opens SAA lessons and identifies English content in Portuguese", () => {
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button.certification-card", "SAA-C03").click();
    cy.get('select[aria-label="Certification"]').should("have.value", "saa-c03");
    cy.get(".domain-card").first().click();
    cy.get(".lesson").should("be.visible");
    cy.get(".language-switch").click();
    cy.contains("As lições e questões SAA-C03 estão disponíveis em inglês.").should("be.visible");
    cy.get(".lesson [lang='en']").should("exist");
  });

  it("starts a 65-question, 130-minute SAA simulation", () => {
    cy.intercept("POST", "/api/attempts").as("startSaa");
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("button.certification-card", "SAA-C03").click();
    cy.get(".jump-back-grid").contains("button", /simulation/i).click();
    cy.contains("button", /Begin 130.minute simulation/).click();
    cy.wait("@startSaa").then(({ request, response }) => {
      expect(request.body.certificationId).to.equal("saa-c03");
      expect(response?.body.questions).to.have.length(65);
      expect(response?.body.durationSeconds).to.equal(7800);
      expect(response?.body.questions[0]).not.to.have.property("correctAnswer");
    });
    cy.get(".question-nav button").should("have.length", 65);
    cy.get(".session-status .timer").should("be.visible");
    cy.get(".question-footer .note-toggle").click();
    cy.get("#question-note").should("be.visible");
  });
});
