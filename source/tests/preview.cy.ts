/// <reference types="cypress" />

describe("standalone preview", () => {
  for (const width of [390, 1024]) {
    it(`offers submission at ${width}px`, () => {
      cy.viewport(width, 844);
      cy.visit("/awstudy/", { onBeforeLoad(win) { win.localStorage.clear(); Object.defineProperty(win.navigator, "language", { value: "en-US" }); } });
      cy.get(".welcome-actions .primary").click();
      cy.contains("button:visible", /^Submit$/).click();
      cy.get("[role=dialog]").should("be.visible");
      cy.focused().type("{esc}");
      cy.get("[role=dialog]").should("not.exist");
      cy.contains("button:visible", /^Submit$/).click();
      cy.contains("[role=dialog] button", "Submit now").click();
      cy.get(".results").should("be.visible");
    });
  }

  it("closes the submit dialog with Escape while its button has focus", () => {
    cy.viewport(1440, 900);
    cy.visit("/awstudy/", { onBeforeLoad(win) { win.localStorage.clear(); Object.defineProperty(win.navigator, "language", { value: "en-US" }); } });
    cy.get(".welcome-actions .primary").click();
    cy.contains("button:visible", /^Submit$/).click();
    cy.get("[role=dialog]").should("be.visible");
    cy.focused().type("{esc}");
    cy.get("[role=dialog]").should("not.exist");
  });

  it("leaves the earlier demo's saved data and preferences untouched", () => {
    const old = { "aif-demo-attempt-v1": '{"version":1,"status":"active"}', "aif-demo-locale": "pt-BR", "aif-demo-theme": "dark" };
    cy.visit("/awstudy/", { onBeforeLoad(win) { win.localStorage.clear(); Object.defineProperty(win.navigator, "language", { value: "en-US" }); for (const [key, value] of Object.entries(old)) win.localStorage.setItem(key, value); } });
    cy.document().its("documentElement.lang").should("eq", "en");
    cy.get(".welcome-actions .primary").should("be.visible").click();
    cy.window().then((win) => { for (const [key, value] of Object.entries(old)) expect(win.localStorage.getItem(key)).to.equal(value); });
  });
});
