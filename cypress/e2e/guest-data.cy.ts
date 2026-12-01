describe("guest history controls", () => {
  it("requires confirmation and removes history from the current view", () => {
    const origin = new URL(Cypress.config("baseUrl") as string).origin;
    cy.request("GET", "/api/bootstrap").then(({ headers: bootstrapHeaders }) => {
      const cookie = (bootstrapHeaders["set-cookie"] as unknown as string[])[0]?.split(";")[0];
      assert.isString(cookie);
      const headers = { origin, cookie };
      const body = { mode: "practice", certificationId: "aif-c01", domainIds: [1], questionCount: 10, timed: false };
      cy.request({ method: "POST", url: "/api/attempts", headers, body }).then(({ body: attempt }) => {
        cy.request({ method: "POST", url: `/api/attempts/${attempt.id}/submit`, headers });
      });
      cy.request({ method: "POST", url: "/api/attempts", headers, body });
    });
    let releaseDeletion!: () => void;
    const pendingDeletion = new Promise<void>((resolve) => { releaseDeletion = resolve; });
    cy.intercept("DELETE", "/api/guest-data", (request) => pendingDeletion.then(() => request.continue())).as("clearHistory");
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.contains("h1", "Continue where you left off.").should("be.visible");
    cy.get("nav button[aria-label=Results]").click({ force: true }).blur();
    cy.get(".result-hero").should("be.visible");
    cy.contains("button", "About & licenses").click();
    cy.get(".about-backdrop").should("have.css", "position", "fixed");
    cy.get("[role=dialog]").should("contain.text", "180 days");
    let confirmed = false;
    cy.window().then((window) => {
      cy.stub(window, "confirm").callsFake(() => confirmed).as("confirm");
    });
    cy.contains("button", "Clear study history").click();
    cy.get("@clearHistory.all").should("have.length", 0);
    cy.get("@confirm").should("have.been.calledOnce");
    cy.contains("button", "Clear study history").should("be.enabled");
    cy.then(() => { confirmed = true; });
    cy.contains("button", "Clear study history").click();
    cy.contains("button", "Clearing study history…").should("be.disabled");
    cy.get("button[aria-label='Close about and licenses']").should("be.disabled");
    cy.get(".about-backdrop").click("topLeft");
    cy.get("[role=dialog]").should("be.visible");
    cy.get("main").should("have.attr", "inert");
    cy.then(() => releaseDeletion());
    cy.wait("@clearHistory").its("response.statusCode").should("eq", 200);
    cy.get("[role=dialog] [role=status]").should("have.text", "Study history cleared.");
    cy.contains("h1", "No completed session yet.").should("be.visible");
    cy.get("button[aria-label='Close about and licenses']").click();
    cy.get("main").should("not.have.attr", "inert");
    cy.get("nav button[aria-label=Home]").click({ force: true });
    cy.contains("h1", "Ready when you are.").should("be.visible");
  });

  it("reports failed deletion in Portuguese and allows a retry", () => {
    cy.intercept("DELETE", "/api/guest-data", { statusCode: 500, body: { error: "Database unavailable" } }).as("clearHistory");
    cy.visit("/?canary=pt-BR");
    cy.contains("button", "Sobre e licenças").click();
    cy.window().then((window) => {
      cy.stub(window, "confirm").returns(true);
    });
    cy.contains("button", "Apagar histórico de estudo").click();
    cy.wait("@clearHistory");
    cy.get("[role=dialog] [role=status]").should("have.text", "Não foi possível apagar seu histórico. Tente novamente.");
    cy.contains("button", "Apagar histórico de estudo").should("be.enabled");
  });
});
